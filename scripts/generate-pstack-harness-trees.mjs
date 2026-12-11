#!/usr/bin/env node

import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PSTACK = join(ROOT, "pstack");
const SKILLS = join(PSTACK, "skills");
// Outside pstack/ so Cursor, which copies the whole plugin folder, does not install these trees too.
const OUT = join(ROOT, "harness", "pstack");
const GUIDE = "docs/guide";
const COMMAND = "node scripts/generate-pstack-harness-trees.mjs";
const GITHUB = "https://github.com/cursor/plugins";
const LSTACK_GITHUB = "https://github.com/LifeMash-app/LStack";
const LSTACK_FILES = new Set([
  "docs/harness/codex.md",
  "docs/harness/codex/pstack-models.md",
  "docs/harness/antigravity.md",
  "docs/harness/antigravity/pstack-models.md",
]);
const LINK = /\]\(([^)\s]+)\)/g;
const README = `# pstack harness trees

This folder is generated from \`pstack/skills\`, \`pstack/agents\`, \`pstack/${GUIDE}\`, \`pstack/docs/harness/\`, \`pstack/hooks/poteto_mode.py\`, \`pstack/assets/logo.png\`, \`pstack/README.md\`, \`pstack/LICENSE\`, and \`pstack/plugin.template.json\`. Do not edit it by hand.

Cursor and Codex use \`pstack/\` directly, Claude Code installs \`claude-code/\`, and Antigravity installs \`antigravity/\`. Each tree leaves out the rest of \`pstack/\`, such as \`pstack/automations\`. A relative link to a pstack file that a tree leaves out points at its source on GitHub instead.

After editing those sources, run \`${COMMAND}\` from the repository root and commit the result.
`;

const TARGETS = [
  {
    name: "claude-code",
    label: "Claude Code",
    adapter: "docs/harness/claude-code.md",
    adapterLine:
      "In Claude Code, read [the Claude Code adapter](../../docs/harness/claude-code.md) once per session before you follow this skill. " +
      "It maps the Cursor names in pstack skills to Claude Code.",
    extraFiles: () => [],
    buildManifests: (template) => [
      ["plugin.json", template],
      [".claude-plugin/plugin.json", template],
    ],
  },
  {
    name: "antigravity",
    label: "Antigravity",
    adapter: "docs/harness/antigravity.md",
    adapterLine:
      "In Antigravity, read [the Antigravity adapter](../../docs/harness/antigravity.md) once per session before you follow this skill. " +
      "It maps the Cursor names in pstack skills to Antigravity.",
    extraFiles: () => [
      join(PSTACK, "docs", "harness", "antigravity", "pstack-models.md"),
      join(PSTACK, "assets", "logo.png"),
      join(PSTACK, "hooks", "poteto_mode.py"),
    ],
    buildManifests: (template) => [
      [
        "plugin.json",
        {
          name: template.name,
          displayName: "LStack (LifeMashStack)",
          version: template.version,
          description: "LifeMashStack. Upstream pstack engineering workflows adapted for Antigravity.",
          author: { name: "LifeMash" },
          homepage: LSTACK_GITHUB,
          repository: LSTACK_GITHUB,
          logo: "assets/logo.png",
          suggestedPrompts: [
            "poteto 모드 켜줘",
            "poteto-mode로 이 작업의 관련 코드와 호출 순서를 조사해줘. 파일은 수정하지 마.",
            "setup-pstack으로 Antigravity 역할별 모델 설정을 확인해줘.",
          ],
        },
      ],
      [
        "hooks.json",
        {
          "lstack-poteto-mode": {
            SessionStart: [
              {
                type: "command",
                command: "python3 ./hooks/poteto_mode.py",
                timeout: 5,
              },
            ],
            PreInvocation: [
              {
                type: "command",
                command: "python3 ./hooks/poteto_mode.py",
                timeout: 5,
              },
            ],
          },
        },
      ],
    ],
    transformAgents: (files) => {
      const entry = files.get("agents/poteto-agent.md");
      if (!entry) return;
      const text = entry.bytes
        .toString("utf8")
        .replace(/^is_background:\s*true\n/m, "")
        .replace(
          /^model:\s*.*\n/m,
          "subagent: true\nmainAgent: false\ntools: [read_file, edit_file, write_file, run_command, manage_task, search_web]\n",
        )
        .replace(
          "search `~/.cursor/plugins/` for a file whose path ends in `skills/poteto-mode/SKILL.md`. If more than one file matches, use the copy whose `.cursor-plugin/plugin.json` has the highest `version`.",
          "search `~/.gemini/config/plugins/` or `.agents/plugins/` for a file whose path ends in `skills/poteto-mode/SKILL.md`. If more than one file matches, use the copy whose `plugin.json` has the highest `version`.",
        );
      entry.bytes = Buffer.from(text);
    },
  },
];

const TERMS = [
  { key: "`Task`", re: /`Task`|\bTask (tool|subagent|call)/ },
  { key: "`AskQuestion`", re: /AskQuestion/ },
  { key: "todolist", re: /\btodo ?list\b/i },
  { key: "generalPurpose", re: /generalPurpose/ },
  { key: "poteto-agent", re: /poteto-agent/ },
  { key: "comment-sicko", re: /comment-sicko/ },
  { key: "`readonly: true`", re: /readonly: (true|false)|readonly\/Ask/ },
  { key: "`environment: \"cloud\"`", re: /environment: "(cloud|local)"/ },
  { key: "cloud_base_branch", re: /cloud_base_branch/ },
  { key: "`run_in_background: true`", re: /run_in_background/ },
  { key: "`resume`", re: /`resume`/ },
  { key: "`file_attachments`", re: /file_attachments/ },
  { key: "claude-", re: /\bclaude-[a-z]+-\d/ },
  { key: "grok-", re: /\bgrok-\d/ },
  { key: "gpt-", re: /\bgpt-\d/ },
  { key: "inherit-parent", re: /inherit-parent/ },
  { key: "pstack-models.mdc", re: /pstack-models\.mdc/ },
  { key: ".cursor/skills/", re: /\.cursor\/skills/ },
  { key: "~/.cursor/plugins/", re: /\.cursor\/plugins|\.cursor-plugin/ },
  { key: ".cursor/rules/", re: /\.cursor\/rules|always-applied rule/ },
  { key: "agent-transcripts", re: /agent-transcripts|\.cursor\/projects/ },
  { key: "Cursor-only features", re: /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/ },
];
const ROUTE_KEY = "Run another pstack skill";
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

const skills = readdirSync(SKILLS).filter((name) => existsSync(join(SKILLS, name, "SKILL.md")));

function classify(skill) {
  const dir = join(SKILLS, skill);
  const others = skills.filter((name) => name !== skill).join("|");
  const route = new RegExp(`the \\*\\*(?<bold>${others})\\*\\* skill|\`/(?<command>${others})\``, "g");
  const linksToSkill = (line, name) => line.includes(`(../${name}/`);
  const namesBareSkill = (line) =>
    [...line.matchAll(route)].some(({ groups }) => !linksToSkill(line, groups.bold ?? groups.command));
  const usesCursorNames = new Set();
  for (const path of walk(dir).filter((path) => path.endsWith(".md"))) {
    const text = readFileSync(path, "utf8");
    for (const term of TERMS) if (term.re.test(text)) usesCursorNames.add(term.key);
    if (text.split("\n").some(namesBareSkill)) usesCursorNames.add(ROUTE_KEY);
  }
  const text = readFileSync(join(dir, "SKILL.md"), "utf8");
  const wrap = usesCursorNames.size > 0 && /^# /m.test(text);
  return { usesCursorNames, wrap };
}

const classes = new Map(skills.map((skill) => [skill, classify(skill)]));
const problems = [];
const users = new Map();
for (const [skill, { usesCursorNames, wrap }] of classes) {
  if (usesCursorNames.size > 0 && !wrap) problems.push(`skills/${skill}/SKILL.md uses Cursor names but has no H1`);
  for (const key of usesCursorNames) users.set(key, [...(users.get(key) ?? []), skill]);
  // Cursor runs a skill by its folder name and Claude Code/Antigravity list it by its frontmatter `name`, so the two must match.
  const frontmatter = readFileSync(join(SKILLS, skill, "SKILL.md"), "utf8").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const name = frontmatter.match(/^name:(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
  if (name !== skill) problems.push(`skills/${skill}/SKILL.md has name ${JSON.stringify(name ?? "")}, not its folder name ${skill}`);
  if (!SKILL_NAME.test(skill) || skill.length > 64) problems.push(`skills/${skill} is not lowercase words joined by hyphens, at most 64 characters`);
}
for (const target of TARGETS) {
  const adapter = readFileSync(join(PSTACK, target.adapter), "utf8");
  for (const [key, using] of users) {
    if (!adapter.includes(key)) problems.push(`${target.label} adapter has no row for ${key}, used by ${using.join(", ")}`);
  }
}
for (const problem of problems) console.log(`FAIL ${problem}`);
if (problems.length > 0) process.exit(1);

// The pstack-relative path that a relative link in `from` points at, if that path exists.
function resolve(from, href) {
  const target = href.replace(/[#?].*/, "");
  if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) return undefined;
  const path = posix.join(posix.dirname(from), target).replace(/\/$/, "");
  return existsSync(join(PSTACK, path)) ? path : undefined;
}

function has(files, path) {
  return files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`));
}

function renderTarget(target) {
  const copies = [
    ...walk(SKILLS).filter((path) => !path.endsWith("/agents/openai.yaml")),
    ...walk(join(PSTACK, "agents")),
    ...walk(join(PSTACK, GUIDE)),
    join(PSTACK, target.adapter),
    ...target.extraFiles(),
    join(PSTACK, "README.md"),
  ];
  const files = new Map(copies.map((path) => [relative(PSTACK, path), file(path)]));
  for (const [skill, { wrap }] of classes) {
    const path = `skills/${skill}/SKILL.md`;
    const text = files
      .get(path)
      .bytes.toString("utf8")
      .replace(/^In Codex, first read \[the Codex adapter\].*\n\n/m, "");
    files.get(path).bytes = Buffer.from(text);
    if (wrap) files.get(path).bytes = Buffer.from(text.replace(/^(# .*)\n+/m, `$1\n\n${target.adapterLine}\n\n`));
  }
  if (target.transformAgents) target.transformAgents(files);
  files.set("LICENSE", file(join(PSTACK, "LICENSE")));
  files.set("LICENSE-cursor-team-kit", file(join(PSTACK, "LICENSE-cursor-team-kit")));
  const template = JSON.parse(readFileSync(join(PSTACK, "plugin.template.json"), "utf8"));
  for (const [path, manifest] of target.buildManifests(template)) {
    files.set(path, { bytes: Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`), executable: false });
  }
  for (const [path, entry] of files) {
    if (!path.endsWith(".md")) continue;
    const text = entry.bytes.toString("utf8").replace(LINK, (link, href) => {
      const resolved = resolve(path, href);
      if (!resolved || resolved.split("/")[0] === ".." || has(files, resolved)) return link;
      const kind = statSync(join(PSTACK, resolved)).isDirectory() ? "tree" : "blob";
      const repository = LSTACK_FILES.has(resolved) ? LSTACK_GITHUB : GITHUB;
      return `](${repository}/${kind}/main/pstack/${resolved}${href.slice(href.search(/[#?]|$/))})`;
    });
    entry.bytes = Buffer.from(text);
  }
  return files;
}

const rendered = new Map([["README.md", { bytes: Buffer.from(README), executable: false }]]);
const dangling = [];
for (const target of TARGETS) {
  const files = renderTarget(target);
  for (const [path, entry] of files) {
    rendered.set(`${target.name}/${path}`, entry);
    if (!path.endsWith(".md")) continue;
    for (const [, href] of entry.bytes.toString("utf8").matchAll(LINK)) {
      const resolved = resolve(path, href);
      if (resolved && !has(files, resolved)) {
        dangling.push(`harness/pstack/${target.name}/${path} links to ${href}, which is not in the tree`);
      }
    }
  }
}
for (const link of dangling) console.log(`FAIL ${link}`);
if (dangling.length > 0) process.exit(1);

if (process.argv.includes("--check")) {
  const onDisk = new Map(existsSync(OUT) ? walk(OUT).map((path) => [relative(OUT, path), file(path)]) : []);
  const drifted = [...new Set([...rendered.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [rendered.get(path), onDisk.get(path)];
    return !want || !have || !want.bytes.equals(have.bytes) || want.executable !== have.executable;
  });
  for (const path of drifted.slice(0, 20)) console.log(`harness/pstack/${path}`);
  if (drifted.length > 0) {
    console.log(`harness/pstack is out of date. Run \`${COMMAND}\` and commit the result.`);
    process.exit(1);
  }
  console.log("harness/pstack is up to date.");
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, { bytes, executable }] of rendered) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
  const wrapped = [...classes.values()].filter(({ wrap }) => wrap).length;
  console.log(`${TARGETS.length} trees (${TARGETS.map((t) => t.name).join(", ")}), ${skills.length} skills, ${wrapped} SKILL.md files with adapter lines`);
}
