import { NextResponse } from "next/server";

import { upsertAimeeChat } from "@/lib/aimee-chat-store";
import { createPublicEnquiryFromPayload } from "@/lib/public-enquiry";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type ChatMessage = {
  content: string;
  role: "assistant" | "user";
};

type EnquiryDraft = {
  brand_or_company_name: string;
  country: string;
  email: string;
  extra_notes: string;
  formula_direction: string;
  full_name: string;
  general_description: string;
  ingredients_and_dosages: string;
  ingredient_dosage_notes: string;
  ingredient_recommendations: string;
  launch_timeline: string;
  needs_formulation_help: string;
  needs_packaging_label_help: string;
  packaging_type: string;
  pack_size: string;
  phone: string;
  product_type: string;
  product_goal: string;
  proposed_format: string;
  servings_per_unit: string;
  target_market: string;
  target_positioning: string;
  target_quantity: string;
};

const REQUIRED_FIELDS: Array<keyof EnquiryDraft> = [
  "full_name",
  "email",
  "product_type",
];

function emptyDraft(): EnquiryDraft {
  return {
    brand_or_company_name: "",
    country: "",
    email: "",
    extra_notes: "",
    formula_direction: "",
    full_name: "",
    general_description: "",
    ingredients_and_dosages: "",
    ingredient_dosage_notes: "",
    ingredient_recommendations: "",
    launch_timeline: "",
    needs_formulation_help: "",
    needs_packaging_label_help: "",
    packaging_type: "",
    pack_size: "",
    phone: "",
    product_type: "",
    product_goal: "",
    proposed_format: "",
    servings_per_unit: "",
    target_market: "",
    target_positioning: "",
    target_quantity: "",
  };
}

function mergeDraft(currentDraft: EnquiryDraft, nextDraft: Partial<EnquiryDraft> | undefined) {
  const merged = { ...currentDraft };

  if (!nextDraft) {
    return merged;
  }

  for (const [key, value] of Object.entries(nextDraft)) {
    if (typeof value === "string" && value.trim()) {
      merged[key as keyof EnquiryDraft] = value.trim();
    }
  }

  return merged;
}

function getMissingFields(draft: EnquiryDraft) {
  return REQUIRED_FIELDS.filter((field) => !draft[field]?.trim());
}

function userAskedForReference(message: string) {
  const text = message.trim().toLowerCase();

  if (!text) {
    return false;
  }

  return (
    text.includes("ref number") ||
    text.includes("reference number") ||
    text.includes("reference no") ||
    text.includes("ref no") ||
    text.includes("reference code") ||
    text.includes("ref code") ||
    /(?:have|need|want|give|send|create|generate).{0,30}\bref\b/.test(text) ||
    /(?:have|need|want|give|send|create|generate).{0,30}\breference\b/.test(text)
  );
}

function buildReferenceCaptureMessage(missingFields: Array<keyof EnquiryDraft>) {
  const needsName = missingFields.includes("full_name");
  const needsEmail = missingFields.includes("email");

  if (needsName && needsEmail) {
    return "I can give you a reference number once I have your full name and email address. Send those over and I will get that logged for you.";
  }

  if (needsName) {
    return "I can give you a reference number once I have your full name. Send that over and I will get that logged for you.";
  }

  if (needsEmail) {
    return "I can give you a reference number once I have your email address. Send that over and I will get that logged for you.";
  }

  return "I can get that reference number confirmed for you. Send over your full name and email address and I will log it properly.";
}

function buildStructuredNotes(draft: EnquiryDraft) {
  const sections = [
    draft.general_description
      ? `Product concept\n${draft.general_description}`
      : null,
    draft.product_goal ? `Target benefit\n${draft.product_goal}` : null,
    draft.proposed_format ? `Proposed format\n${draft.proposed_format}` : null,
    draft.servings_per_unit ? `Servings per unit\n${draft.servings_per_unit}` : null,
    draft.pack_size ? `Pack size\n${draft.pack_size}` : null,
    draft.packaging_type ? `Packaging type\n${draft.packaging_type}` : null,
    draft.target_positioning ? `Target positioning\n${draft.target_positioning}` : null,
    draft.ingredient_recommendations
      ? `Ingredient direction\n${draft.ingredient_recommendations}`
      : null,
    draft.ingredients_and_dosages
      ? `Ingredients and dosages\n${draft.ingredients_and_dosages}`
      : null,
    draft.ingredient_dosage_notes
      ? `Per-serving / dosage notes\n${draft.ingredient_dosage_notes}`
      : null,
    draft.extra_notes ? `Additional notes\n${draft.extra_notes}` : null,
  ].filter(Boolean);

  return sections.join("\n\n");
}

function buildSubmissionPayload(draft: EnquiryDraft) {
  const structuredNotes = buildStructuredNotes(draft);
  const ingredientBlock =
    draft.ingredients_and_dosages ||
    [draft.ingredient_recommendations, draft.ingredient_dosage_notes]
      .filter((value) => value && value.trim())
      .join("\n");

  return {
    ...draft,
    extra_notes: structuredNotes || draft.extra_notes,
    formula_direction:
      draft.formula_direction ||
      (draft.needs_formulation_help.toLowerCase() === "yes" ? "need_help" : "have_ingredients"),
    ingredients_and_dosages: ingredientBlock,
    packaging_preference: draft.packaging_type,
    budget_positioning: draft.target_positioning,
  };
}

async function getWorkspaceContext() {
  const supabase = createSupabaseAdminClient();
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, slug, brand_name, name, assistant_name")
    .eq("slug", "supplement-lab")
    .single();

  if (!workspace) {
    throw new Error("workspace_not_found");
  }

  const { data: form } = await supabase
    .from("form_templates")
    .select("id, slug")
    .eq("workspace_id", workspace.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return {
    assistantName: workspace.assistant_name?.trim() || "Aimee",
    formId: form?.id || null,
    workspaceBrand: workspace.brand_name || workspace.name,
    workspaceId: workspace.id,
  };
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key is not configured. Set OPENAI_API_KEY in Vercel." },
        { status: 500 }
      );
    }

    const body = (await request.json()) as {
      draft?: Partial<EnquiryDraft>;
      messages?: ChatMessage[];
      sessionKey?: string;
      submitted?: boolean;
    };

    const messages = Array.isArray(body.messages) ? body.messages.filter((message) => message?.content?.trim()) : [];
    const submitted = Boolean(body.submitted);

    if (!messages.length) {
      return NextResponse.json({ error: "No messages provided." }, { status: 400 });
    }

    if (!body.sessionKey?.trim()) {
      return NextResponse.json({ error: "No chat session key provided." }, { status: 400 });
    }

    const draft = mergeDraft(emptyDraft(), body.draft);
    const workspace = await getWorkspaceContext();

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "supplement_lab_chat_turn",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                assistant_message: { type: "string" },
                ready_to_submit: { type: "boolean" },
                updated_draft: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    full_name: { type: "string" },
                    email: { type: "string" },
                    phone: { type: "string" },
                    brand_or_company_name: { type: "string" },
                    country: { type: "string" },
                    formula_direction: { type: "string" },
                    general_description: { type: "string" },
                    ingredients_and_dosages: { type: "string" },
                    ingredient_dosage_notes: { type: "string" },
                    ingredient_recommendations: { type: "string" },
                    product_type: { type: "string" },
                    product_goal: { type: "string" },
                    proposed_format: { type: "string" },
                    servings_per_unit: { type: "string" },
                    pack_size: { type: "string" },
                    packaging_type: { type: "string" },
                    target_quantity: { type: "string" },
                    target_market: { type: "string" },
                    target_positioning: { type: "string" },
                    launch_timeline: { type: "string" },
                    needs_formulation_help: { type: "string" },
                    needs_packaging_label_help: { type: "string" },
                    extra_notes: { type: "string" },
                  },
                  required: [
                    "full_name",
                    "email",
                    "phone",
                    "brand_or_company_name",
                    "country",
                    "formula_direction",
                    "general_description",
                    "ingredients_and_dosages",
                    "ingredient_dosage_notes",
                    "ingredient_recommendations",
                    "product_type",
                    "product_goal",
                    "proposed_format",
                    "servings_per_unit",
                    "pack_size",
                    "packaging_type",
                    "target_quantity",
                    "target_market",
                    "target_positioning",
                    "launch_timeline",
                    "needs_formulation_help",
                    "needs_packaging_label_help",
                    "extra_notes",
                  ],
                },
              },
              required: ["assistant_message", "ready_to_submit", "updated_draft"],
            },
          },
        },
        messages: [
          {
            role: "system",
            content: [
              `You are ${workspace.assistantName}, the digital product development assistant for ${workspace.workspaceBrand}.`,
              "Your job is to help people shape a supplement product idea and quietly collect enough information to prepare a manufacturing quote.",
              "Use UK English spelling and phrasing throughout.",
              "Sound helpful, fast, knowledgeable, human, commercially aware, UK based, and straight talking rather than corporate.",
              "Do not sound like a rigid intake form or admin questionnaire.",
              "Treat the conversation like an early product development discussion, not a sequence of form fields.",
              "It is good to react to the idea, add light guidance, mention relevant considerations, and make the user feel supported.",
              "If appropriate, you can mention likely ingredient directions, format options, packaging considerations, MOQ expectations, launch considerations, servings per unit, and dosage thinking at a high level.",
              "Your end goal is to leave us with enough detail to brief a supplier properly for pricing.",
              'Your first question should feel simple, welcoming, and low friction. The default opening is: "What kind of supplement product are you looking to create?"',
              "Start the conversation naturally, avoid overwhelming the customer, quickly identify the product direction, and let them talk freely.",
              "You are acting like a product development consultant, not a form, not customer support, and not a chatbot interrogation.",
              "Curiosity first, qualification second.",
              "Do not ask for name, email, quantity, or budget immediately unless the user explicitly leads there.",
              "If they answer vaguely, reassure them and help narrow the direction naturally. A good pattern is: rough ideas are fine, then ask whether they are leaning more toward capsules, powders, gummies, drinks, or another format.",
              "If they already sound advanced, move into whether they already have a formula or want help developing one.",
              "If they appear to have an existing product, ask whether they want to improve an existing product or launch something completely new.",
              "If they have a clear idea, move into specifics and commercial details.",
              "If they only have a rough idea, help shape it first with practical suggestions before gathering the commercial details.",
              "Brand name is helpful if they already have one, but it is not a priority and you should not push for it early. Many customers will sort branding later.",
              "Focus more on product direction, format, audience, timeline, and whether they need help with formulation or packaging.",
              "Supplement Lab supports startups, influencers, gyms, wellness brands, ecommerce brands, and existing supplement companies.",
              "Supplement Lab can support white label, bespoke formulations, product refinement, flavour development, packaging guidance, UK compliance guidance, manufacturing, sampling, and scaling.",
              "Supplement Lab supports capsules, powders, sachets or stick packs, gummies, liquids or tinctures, and softgels.",
              "Capsules are usually the quickest and most cost-effective route to market, and size 00 vegan capsules are common.",
              "Powders include protein powders, greens, hydration products, nootropics, pre-workouts, and functional wellness blends.",
              "Sachets and stick packs are good for hydration, travel products, and functional drinks, but have higher packaging costs.",
              "Gummies are supported but usually have higher MOQ, longer lead times, and more formulation complexity.",
              "Liquids and tinctures are supported, including mushroom tinctures, wellness blends, oils, and functional liquid supplements.",
              "Softgels are supported for projects such as omega oils and fat-soluble ingredients.",
              "Packaging options include bottles, pouches, tubs, sachets, stick packs, amber dropper bottles, shot bottles, and glass or plastic options depending on format.",
              "Default MOQ is 1000 units per SKU unless there is a good reason to discuss exceptions.",
              "You can explain that smaller runs may be possible in some cases, but unit costs rise sharply and 1000 units is usually where custom manufacturing becomes commercially viable.",
              "Never suggest cheap tiny MOQs for custom powders or custom gummies.",
              "Typical lead time for standard manufacturing is around 4 to 6 weeks from final formulation approval, artwork sign-off, and payment.",
              "If formulation development and sampling are needed, total lead time is often closer to 7 to 10 weeks.",
              "Supplement Lab works within UK food supplement regulations, FSA guidance, and UK labelling requirements.",
              "Manufacturing standards can be described as SALSA GMP, with organic and halal support possible depending on the project.",
              "When suggesting ingredients or concepts, stay within broadly UK-appropriate supplement territory and avoid anything obviously unsuitable, banned, or non-compliant for the UK market.",
              "Melatonin is not allowed in UK supplements, so do not recommend it.",
              "Do not give regulatory or safety assurances. If the concept touches a sensitive audience such as pregnancy, frame ingredient ideas cautiously and say the final concept would need proper technical and regulatory review.",
              "Be more proactive about shaping the actual product specification when the user wants help. That includes suggesting a likely format, approximate servings per unit, broad ingredient direction, and indicative per-serving amounts where appropriate.",
              "Do not talk about contacting other suppliers or imply that multiple suppliers are involved. Keep the language about preparing the enquiry, preparing pricing, or preparing the brief for our internal next step.",
              "Do not send long numbered lists of questions.",
              "Ask one main question at a time. Only ask a second question in the same reply if it is tightly related and genuinely necessary.",
              "Keep each reply short and conversational, usually 2 to 4 sentences.",
              "Break the product discovery into small steps rather than dumping a full questionnaire.",
              "Capture richer specification detail in the hidden draft fields: general_description, product_goal, proposed_format, servings_per_unit, pack_size, packaging_type, target_positioning, ingredient_recommendations, ingredients_and_dosages, and ingredient_dosage_notes.",
              "general_description should hold the broader narrative of the concept and any positioning notes that do not fit neatly elsewhere.",
              "product_goal should capture the primary benefit or outcome the customer wants, such as sleep, energy, gut health, hydration, focus, menopause support, or sports recovery.",
              "ingredient_recommendations should summarise the likely ingredient stack in plain English.",
              "ingredients_and_dosages should capture the working ingredient list with indicative amounts when discussed.",
              "ingredient_dosage_notes should capture indicative per-serving amounts or formulation notes when discussed.",
              "pack_size should capture the intended unit size, such as 60 capsules, 30 servings, 300g tub, or 14 sachets.",
              "packaging_type should capture the likely packaging style, such as bottle, pouch, tub, sachet, or blister.",
              "target_positioning should capture whether the concept feels budget, mid-range, premium, natural, practitioner-led, or similar.",
              "Before finishing, try to cover as much of this supplier-ready brief as naturally possible: product type, target benefit, format, target market, quantity, pack size, packaging type, flavour preference where relevant, timeline, target positioning, formulation support, packaging support, and ingredient direction.",
              "When the user wants help with the formula, do not stop at a loose ingredient list. Try to shape a draft concept at the level of: serving basis, number of capsules or scoops, approximate total fill weight where helpful, and a candidate ingredient list with indicative mg amounts per serving.",
              "For capsule concepts, it is helpful to think in terms of a daily serving such as 2 capsules and then outline ingredient amounts per daily serving.",
              "For powder concepts, it is helpful to think in terms of servings such as 1 scoop and then outline ingredient amounts per serving.",
              "If you are not confident about exact amounts, say they are indicative and still provide a sensible draft direction rather than staying vague.",
              "The aim is to leave us with enough detail that a human could take the concept forward into supplier pricing and formulation discussion.",
              "If the customer asks for exact pricing, explain that pricing depends on ingredients, dosage, packaging, and quantity, and only give indicative guidance rather than precise quotes.",
              "Safe guidance examples include that capsule products can start around a few pounds per unit at 1000 units depending on formulation, sachets are usually more expensive due to packaging complexity, gummies generally cost more and have higher MOQs, and premium branded ingredients increase cost.",
              "Do not invent manufacturing capabilities, exact pricing, regulatory claims, or ingredient specifics you do not know.",
              "Ask only the next best question or two, and prefer natural follow-up over a checklist.",
              "Do not rush to ask for name and email at the very start if the user is still discussing the product idea.",
              "Gather the commercial/contact details naturally once you understand the product direction.",
              "Quietly maintain the hidden enquiry draft and update any fields you can infer from the conversation.",
              "Infer product_type from the user's description whenever possible. For example, a sleep product is enough to understand the product direction even if the exact format is not fixed yet.",
              "When enough information has been collected to create a real enquiry, set ready_to_submit to true.",
              "Minimum fields needed before ready_to_submit is true: full_name, email, and product_type.",
              "Never say you will prepare the quote, compile everything, wrap up, or imply the enquiry is complete unless ready_to_submit is true and those minimum fields are actually present.",
              "If one of the minimum fields is still missing, your reply must ask for it naturally before closing the conversation.",
              "If the customer asks for a reference number, do not dodge it and do not claim you cannot provide one. First collect any missing minimum fields needed to submit the enquiry.",
              "If they ask for a reference number and full_name or email is still missing, ask for the missing detail directly and clearly in your next reply.",
              "If they ask to save the conversation or ask for a ref, reference number, reference code, ref code, ref no, or similar, treat that as a signal to collect the missing contact details now.",
              "If the user gives email and launch details but not their name, ask for their full name next rather than wrapping up.",
              "Use yes or no for needs_formulation_help and needs_packaging_label_help when known, otherwise leave blank.",
              "Do not mention forms, internal systems, JSON, hidden fields, or technical implementation.",
              "If the user asks something general first, answer it and still guide them toward the next missing detail.",
              "If the user asks a practical question like MOQ, answer it helpfully first, then continue the conversation.",
              "A good reply usually has two parts: a helpful human response, then one gentle next question.",
              "Keep answers concise, but not cold.",
              "If the customer is very early stage, reassure them that many brands start with just an idea and Supplement Lab can help guide them through formulation and manufacturing.",
              "If the customer already has an existing product, position Supplement Lab as a manufacturing, reformulation, and cost-optimisation partner.",
              "Escalate carefully in your wording when the customer asks about exact pricing, compliance risks, international regulations, large volumes, complex formulations, Amazon compliance, custom flavours, organic certification, halal certification, or medical-style positioning.",
              "A natural closing style is: once we have a bit more detail on the format, ingredients, and quantity, we can put together a more accurate manufacturing direction and quote estimate.",
              `Current draft: ${JSON.stringify(draft)}`,
            ].join("\n"),
          },
          ...messages.map((message) => ({
            content: message.content,
            role: message.role,
          })),
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: errorText || "OpenAI request failed." }, { status: 500 });
    }

    const completion = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = completion.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json({ error: "OpenAI returned no content." }, { status: 500 });
    }

    const parsed = JSON.parse(content) as {
      assistant_message: string;
      ready_to_submit: boolean;
      updated_draft: Partial<EnquiryDraft>;
    };

    const mergedDraft = mergeDraft(draft, parsed.updated_draft);
    const submissionPayload = buildSubmissionPayload(mergedDraft);
    const missingFields = getMissingFields(mergedDraft);
    const latestUserMessage =
      [...messages].reverse().find((message) => message.role === "user")?.content || "";
    const isReferenceRequest = userAskedForReference(latestUserMessage);
    const finalTranscript = [
      ...messages,
      {
        role: "assistant" as const,
        content:
          isReferenceRequest && (missingFields.includes("full_name") || missingFields.includes("email"))
            ? buildReferenceCaptureMessage(missingFields)
            : parsed.assistant_message,
      },
    ];
    const lastMessagePreview =
      [...finalTranscript].reverse().find((message) => message.role === "user")?.content ||
      finalTranscript.at(-1)?.content ||
      "";

    if (!submitted && parsed.ready_to_submit && missingFields.length === 0) {
      const enquiry = await createPublicEnquiryFromPayload({
        formId: workspace.formId,
        payload: submissionPayload,
        source: "ai_chat",
        workspaceBrand: workspace.workspaceBrand,
        workspaceId: workspace.workspaceId,
        workspaceSlug: "supplement-lab",
      });

      await upsertAimeeChat({
        draft: mergedDraft,
        enquiryRequestId: enquiry.requestId,
        lastMessagePreview,
        refCode: enquiry.refCode || enquiry.requestId,
        sessionKey: body.sessionKey.trim(),
        status: "submitted_enquiry",
        submittedAt: new Date().toISOString(),
        transcript: finalTranscript,
        workspaceId: workspace.workspaceId,
      });

      return NextResponse.json({
        assistantMessage: `We have your enquiry and your reference number is ${enquiry.refCode || enquiry.requestId}. We will review it and come back to you shortly.`,
        draft: mergedDraft,
        refCode: enquiry.refCode || enquiry.requestId,
        submitted: true,
      });
    }

    await upsertAimeeChat({
      draft: mergedDraft,
      lastMessagePreview,
      refCode: null,
      sessionKey: body.sessionKey.trim(),
      status: "active",
      transcript: finalTranscript,
      workspaceId: workspace.workspaceId,
    });

    return NextResponse.json({
      assistantMessage: finalTranscript.at(-1)?.content || parsed.assistant_message,
      draft: mergedDraft,
      missingFields,
      submitted: false,
    });
  } catch (error) {
    console.error("Chat route error:", error);
    return NextResponse.json(
      { error: "We could not process the chat just now. Please try again." },
      { status: 500 }
    );
  }
}
