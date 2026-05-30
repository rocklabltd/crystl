function escapeAttribute(value: string) {
  return value.replace(/&/g, "&amp;").replace(/\"/g, "&quot;");
}

type SnippetInput = {
  appUrl: string;
  formName: string;
  formSlug: string;
  workspaceName: string;
  workspaceSlug: string;
};

export function buildPublicFormUrl({ appUrl, formSlug, workspaceSlug }: Pick<SnippetInput, "appUrl" | "formSlug" | "workspaceSlug">) {
  return `${appUrl.replace(/\/$/, "")}/w/${workspaceSlug}/f/${formSlug}`;
}

export function buildFormSnippet({
  appUrl,
  formName,
  formSlug,
  workspaceName,
  workspaceSlug,
}: SnippetInput) {
  const publicFormUrl = buildPublicFormUrl({ appUrl, formSlug, workspaceSlug });
  const escapedUrl = escapeAttribute(publicFormUrl);
  const escapedTitle = escapeAttribute(`${workspaceName} ${formName}`);

  return {
    button: `<!-- Crystl hosted form button -->\n<a href="${escapedUrl}" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;justify-content:center;padding:14px 22px;border-radius:14px;background:#111827;color:#ffffff;text-decoration:none;font-weight:600;font-family:Arial,sans-serif;">Request a quote</a>\n`,
    iframe: `<!-- Crystl hosted form embed -->\n<div id="crystl-form-${formSlug}"></div>\n<script>\n(function () {\n  var container = document.getElementById("crystl-form-${formSlug}");\n  if (!container) return;\n\n  var iframe = document.createElement("iframe");\n  var formUrl = new URL("${escapedUrl}");\n\n  iframe.src = formUrl.toString();\n  iframe.title = "${escapedTitle}";\n  iframe.loading = "eager";\n  iframe.style.width = "100%";\n  iframe.style.height = "760px";\n  iframe.style.minHeight = "760px";\n  iframe.style.border = "0";\n  iframe.style.background = "transparent";\n  iframe.style.display = "block";\n  iframe.style.transition = "height 160ms ease";\n\n  function handleResize(event) {\n    if (event.origin !== formUrl.origin) return;\n    if (!event.data || event.data.type !== "crystl:form-resize") return;\n    if (event.data.slug !== "${formSlug}") return;\n    if (typeof event.data.height !== "number" || event.data.height <= 0) return;\n\n    iframe.style.height = Math.max(760, event.data.height) + "px";\n  }\n\n  window.addEventListener("message", handleResize);\n  container.appendChild(iframe);\n})();\n</script>\n<noscript>\n  <a href="${escapedUrl}" target="_blank" rel="noreferrer">Open the form</a>\n</noscript>\n`,
  };
}
