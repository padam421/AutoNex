import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const build = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(build, "..", "..");
const output = path.join(root, "outputs", "NSA6_AutoNex");
const runtime = "C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies";
const skill = "C:/Users/Padam Kishore/.codex/plugins/cache/openai-primary-runtime/presentations/26.1105.12137/skills/presentations";
const { Presentation, PresentationFile } = await import(pathToFileURL(path.join(runtime, "node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs")));
const { finalizePresentation } = await import(pathToFileURL(path.join(skill, "container_tools/artifact_tool_utils.mjs")));
process.env.RUNTIME_NODE_MODULES = path.join(runtime, "node/node_modules");
process.env.RUNTIME_BIN_DIR = path.join(runtime, "bin/override");

const FONT = "Segoe UI";
const candidate=path.join(build,"AutoNex_NSA6_draft.pptx");
const finalPath=path.join(output,"AutoNex_NSA6_Student_Pitch.pptx");
const result=await finalizePresentation({
  workspaceDir:root,candidatePath:candidate,finalPath,
  pythonExecutable:path.join(runtime,"python/python.exe"),
  integrityValidatorPath:path.join(skill,"container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath:path.join(skill,"container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs:["--expected-slide-size-emu","12192000,6858000","--validate-heading-fit"],
  explicitTotalSlideCount:8,
  fontPolicy:{basis:"design",families:[FONT]},
  verifyArtifactToolImport:true,
  receiptPath:path.join(build,"pptx.validation.json"),
});
console.log(JSON.stringify(result,null,2));

