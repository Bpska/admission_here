"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Extension, Node, mergeAttributes, type JSONContent } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import DOMPurify from "dompurify";
import { marked } from "marked";
import { SelectWithCustom } from "./blog-studio/SelectWithCustom";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Highlighter,
  Link2,
  Unlink,
  ImagePlus,
  List,
  ListOrdered,
  Quote,
  Minus,
  Table2,
  Blocks,
  Search,
  Maximize2,
  Minimize2,
  Undo2,
  Redo2,
  Eraser,
  X,
  Plus,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { blogBlocksForEditor } from "@/lib/blog-content";
import { useScrollLock } from "@/hooks/useScrollLock";
import type { SeoCheckResult } from "@/lib/blog-seo/types";

const SEO_DECORATION_KEY = new PluginKey("seoIssueHighlighter");

const BlogBlock = Node.create({
  name: "blogBlock",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      kind: {
        default: "tldr",
        parseHTML: (element) => element.getAttribute("data-blog-block"),
        rendered: false,
      },
      slug: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-college-slug") || "",
        rendered: false,
      },
      tableJson: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-table-json") || "",
        rendered: false,
      },
      tableHtml: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-table-html") || "",
        rendered: false,
      },
      calloutJson: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-callout-json") || "",
        rendered: false,
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-blog-block]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    let label = "Article block";
    const kind = node.attrs.kind;
    if (kind === "college") label = `College card: ${node.attrs.slug}`;
    else if (kind === "live") label = "Live updates block";
    else if (kind === "tldr") label = "Article summary block";
    else if (kind === "rich-table") {
      try {
        const t = JSON.parse(node.attrs.tableJson || "{}");
        label = `Table: ${t.title || "Educational Data"} (${t.rows?.length || 0} rows)`;
      } catch {
        label = "Educational Table Block";
      }
    } else if (kind === "raw-table") {
      label = "Structured Table Block (preserved HTML table)";
    } else if (kind === "callout") {
      try {
        const c = JSON.parse(node.attrs.calloutJson || "{}");
        label = `[${c.kind || "Block"}] ${c.title || "Educational Block"}`;
      } catch {
        label = "Educational Callout Block";
      }
    }
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-blog-block": node.attrs.kind,
        ...(node.attrs.slug ? { "data-college-slug": node.attrs.slug } : {}),
        ...(node.attrs.tableJson ? { "data-table-json": node.attrs.tableJson } : {}),
        ...(node.attrs.tableHtml ? { "data-table-html": node.attrs.tableHtml } : {}),
        ...(node.attrs.calloutJson ? { "data-callout-json": node.attrs.calloutJson } : {}),
      }),
      label,
    ];
  },
});

function editorHtml(content: string) {
  const html = marked.parse(blogBlocksForEditor(content), { async: false, breaks: true });
  return DOMPurify.sanitize(html, {
    ADD_ATTR: [
      "data-blog-block",
      "data-college-slug",
      "data-table-json",
      "data-table-html",
      "data-callout-json",
    ],
  });
}

function validLink(value: string, image = false) {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return (image ? ["https:", "http:"] : ["https:", "http:", "mailto:", "tel:"]).includes(
      new URL(value).protocol,
    );
  } catch {
    return false;
  }
}

const EDUCATIONAL_BLOCK_TYPES = [
  { kind: "eligibility", label: "Eligibility Criteria Block", defaultTitle: "Eligibility Criteria", defaultBody: "Review subject, minimum marks, and entrance qualification requirements carefully." },
  { kind: "admission", label: "Admission Process Block", defaultTitle: "Admission Process", defaultBody: "Step-by-step registration, document verification, and allotment process." },
  { kind: "steps", label: "Step-by-Step Guide", defaultTitle: "Step-by-Step Application Guide", defaultBody: "1. Register on official portal. 2. Fill academic details. 3. Upload documents & verify." },
  { kind: "takeaway", label: "Key Takeaway Box", defaultTitle: "Key Takeaway", defaultBody: "Always verify official admission notices before submitting fees." },
  { kind: "info", label: "Information Box", defaultTitle: "Important Information", defaultBody: "Relevant notes for students and parents." },
  { kind: "notice", label: "Important Notice Block", defaultTitle: "Official Notice Reminder", defaultBody: "Check the official counselling portal for updated round dates." },
  { kind: "warning", label: "Warning / Verification Alert", defaultTitle: "Editorial Verification Note", defaultBody: "Tuition and hostel charges can change each academic session." },
  { kind: "scholarship", label: "Scholarship Information Block", defaultTitle: "Scholarship & Fee Waiver Options", defaultBody: "Verify merit, income, and state domicile scholarship deadlines." },
  { kind: "checklist", label: "Student Document Checklist", defaultTitle: "Required Documents Checklist", defaultBody: "Keep original marksheets, ID proof, category & domicile certificates ready." },
  { kind: "document", label: "PDF / Brochure Document Link", defaultTitle: "Official Information Brochure (PDF)", defaultBody: "Verify course rules in the official institutional prospectus." },
  { kind: "video", label: "Educational Video Link (YouTube/Vimeo)", defaultTitle: "Campus & Counselling Walkthrough Video", defaultBody: "Official video guide." },
  { kind: "citation", label: "Official Source Citation Block", defaultTitle: "Official Reference Citation", defaultBody: "Verified against statutory authority portal." },
  { kind: "cta", label: "Student Call-to-Action Block", defaultTitle: "Compare Colleges & Check Cutoffs", defaultBody: "Use the Admission Here directory and rank predictor tools to shortlist colleges." },
];

const TABLE_PRESETS = [
  {
    label: "College Comparison Table",
    headers: ["College Name", "Location", "Ownership", "Course / Key Highlights"],
    rows: [
      ["Institution 1", "City, State", "Public / Private", "Verify official website"],
      ["Institution 2", "City, State", "Public / Private", "Verify official website"],
    ],
  },
  {
    label: "Course & Fees Table",
    headers: ["Programme / Degree", "Duration", "Tuition Fee (Verify Notice)", "Entrance Exam"],
    rows: [["B.Tech / MBA", "4 Years / 2 Years", "Verify prospectus", "JEE Main / OJEE / CAT"]],
  },
  {
    label: "Cutoff Analysis Table",
    headers: ["Course / Specialization", "Category / Quota", "Opening Rank", "Closing Rank"],
    rows: [["Computer Science", "General / All India", "Verify official round", "Verify official round"]],
  },
  {
    label: "Placement Statistics Table",
    headers: ["Graduating Batch", "Metric Type", "Reported Figure", "Official Report Link"],
    rows: [["Recent Batch", "Median / Average Package", "Verify NIRF / Report", "Official Portal"]],
  },
  {
    label: "Important Dates Table",
    headers: ["Event / Stage", "Tentative / Announced Date", "Status", "Official Portal"],
    rows: [["Online Registration", "Check Official Notice", "Pending / Announced", "Official Website"]],
  },
];

export function RichBlogEditor({
  value,
  onChange,
  onBusyChange,
  highlightedIssue,
  focusSignal = 0,
  onDismissIssue,
}: {
  value: string;
  onChange: (value: string) => void;
  onBusyChange: (busy: boolean) => void;
  highlightedIssue?: SeoCheckResult | null;
  focusSignal?: number;
  onDismissIssue?: () => void;
}) {
  const lastValue = useRef(value);
  const selection = useRef({ from: 1, to: 1 });
  const issueRef = useRef<{ issue: SeoCheckResult | null }>({ issue: highlightedIssue || null });
  issueRef.current = { issue: highlightedIssue || null };
  const [dialog, setDialog] = useState<"link" | "images" | "table" | "block" | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [showFind, setShowFind] = useState(false);
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");

  // Link & Image state
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // Table Builder state
  const [tableTitle, setTableTitle] = useState("Comparison Table");
  const [tableHeaders, setTableHeaders] = useState<string[]>(TABLE_PRESETS[0].headers);
  const [tableRows, setTableRows] = useState<string[][]>(TABLE_PRESETS[0].rows);

  // Educational Block state
  const [blockKind, setBlockKind] = useState(EDUCATIONAL_BLOCK_TYPES[0].kind);
  const [blockTitle, setBlockTitle] = useState(EDUCATIONAL_BLOCK_TYPES[0].defaultTitle);
  const [blockBody, setBlockBody] = useState(EDUCATIONAL_BLOCK_TYPES[0].defaultBody);
  const [blockItemsText, setBlockItemsText] = useState("");
  const [blockUrl, setBlockUrl] = useState("");
  const [blockLinkLabel, setBlockLinkLabel] = useState("");

  useScrollLock(Boolean(dialog) || fullscreen);

  const SeoHighlightExtension = useMemo(
    () =>
      Extension.create({
        name: "seoIssueHighlighter",
        addProseMirrorPlugins() {
          return [
            new Plugin({
              key: SEO_DECORATION_KEY,
              props: {
                decorations(state) {
                  const issue = issueRef.current.issue;
                  if (!issue) return DecorationSet.empty;

                  const decorations: Decoration[] = [];
                  let firstParagraphDone = false;
                  let hasH2 = false;
                  let firstBlockNode: { pos: number; size: number } | null = null;

                  state.doc.descendants((node, pos) => {
                    if (!firstBlockNode && node.isBlock && node.textContent.trim().length > 0) {
                      firstBlockNode = { pos, size: node.nodeSize };
                    }

                    if (node.type.name === "heading" && node.attrs.level === 2) {
                      hasH2 = true;
                    }

                    if (
                      !firstParagraphDone &&
                      node.type.name === "paragraph" &&
                      node.textContent.trim().length > 0
                    ) {
                      firstParagraphDone = true;
                      if (
                        issue.id === "clear-intro" ||
                        issue.id === "primary-topic-relevance" ||
                        issue.id === "word-count-readability"
                      ) {
                        decorations.push(
                          Decoration.node(pos, pos + node.nodeSize, {
                            class: "seo-issue-node",
                          }),
                        );
                        if (node.content.size > 0) {
                          decorations.push(
                            Decoration.inline(pos + 1, pos + node.nodeSize - 1, {
                              class: "seo-issue-underline",
                              title: issue.recommendation,
                            }),
                          );
                        }
                      }
                    }

                    if (
                      issue.id === "heading-hierarchy" &&
                      node.type.name === "heading" &&
                      node.attrs.level === 1
                    ) {
                      decorations.push(
                        Decoration.node(pos, pos + node.nodeSize, {
                          class: "seo-issue-node",
                        }),
                      );
                      if (node.content.size > 0) {
                        decorations.push(
                          Decoration.inline(pos + 1, pos + node.nodeSize - 1, {
                            class: "seo-issue-underline",
                            title: "Change body H1 to Heading 2 or Heading 3",
                          }),
                        );
                      }
                    }

                    if (
                      issue.id === "body-image-alt" &&
                      node.type.name === "image" &&
                      !String(node.attrs.alt || "").trim()
                    ) {
                      decorations.push(
                        Decoration.node(pos, pos + node.nodeSize, {
                          class: "seo-issue-node",
                        }),
                      );
                    }
                  });

                  if (
                    issue.id === "heading-hierarchy" &&
                    !hasH2 &&
                    decorations.length === 0 &&
                    firstBlockNode
                  ) {
                    const fb = firstBlockNode as { pos: number; size: number };
                    decorations.push(
                      Decoration.node(fb.pos, fb.pos + fb.size, {
                        class: "seo-issue-node",
                      }),
                    );
                    if (fb.size > 2) {
                      decorations.push(
                        Decoration.inline(fb.pos + 1, fb.pos + fb.size - 1, {
                          class: "seo-issue-underline",
                          title: issue.recommendation,
                        }),
                      );
                    }
                  }

                  // Empty document / missing first paragraph fallback
                  if (
                    (issue.id === "clear-intro" || issue.id === "word-count-readability") &&
                    decorations.length === 0 &&
                    state.doc.firstChild
                  ) {
                    decorations.push(
                      Decoration.node(0, state.doc.firstChild.nodeSize, {
                        class: "seo-issue-node",
                      }),
                    );
                  }

                  return DecorationSet.create(state.doc, decorations);
                },
              },
            }),
          ];
        },
      }),
    [],
  );

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          defaultProtocol: "https",
          HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
        },
      }),
      Image.configure({ allowBase64: false }),
      Highlight,
      BlogBlock,
      SeoHighlightExtension,
    ],
    content: typeof window === "undefined" ? "" : editorHtml(value),
    editorProps: {
      attributes: {
        class: "blog-prose min-h-[380px] p-4 focus:outline-none",
        role: "textbox",
        "aria-label": "Blog article",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      lastValue.current = html;
      onChange(html);
    },
  });

  useEffect(() => {
    if (editor && value !== lastValue.current) {
      editor.commands.setContent(editorHtml(value), { emitUpdate: false });
      lastValue.current = value;
    }
  }, [editor, value]);

  // Refresh ProseMirror decorations and scroll cursor onto target line when Go to Field is clicked
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.view.dispatch(
      editor.state.tr.setMeta(SEO_DECORATION_KEY, {
        id: highlightedIssue?.id || null,
        focusSignal,
      }),
    );

    if (!highlightedIssue || focusSignal === 0) return;

    let targetSelectionPos: number | null = null;
    editor.state.doc.descendants((node, pos) => {
      if (targetSelectionPos !== null) return false;
      if (
        (highlightedIssue.id === "clear-intro" ||
          highlightedIssue.id === "primary-topic-relevance" ||
          highlightedIssue.id === "word-count-readability") &&
        node.type.name === "paragraph" &&
        node.textContent.trim().length > 0
      ) {
        targetSelectionPos = Math.max(1, pos + node.nodeSize - 1);
        return false;
      }
      if (
        highlightedIssue.id === "heading-hierarchy" &&
        node.type.name === "heading" &&
        node.attrs.level === 1
      ) {
        targetSelectionPos = Math.max(1, pos + 1);
        return false;
      }
      if (
        highlightedIssue.id === "body-image-alt" &&
        node.type.name === "image" &&
        !String(node.attrs.alt || "").trim()
      ) {
        targetSelectionPos = Math.max(1, pos);
        return false;
      }
      return true;
    });

    if (targetSelectionPos !== null) {
      const clamped = Math.min(targetSelectionPos, editor.state.doc.content.size);
      setTimeout(() => {
        if (!editor.isDestroyed) {
          editor.chain().focus().setTextSelection(clamped).scrollIntoView().run();
        }
      }, 150);
    }
  }, [editor, highlightedIssue, focusSignal]);

  const headingsOutline = useMemo(() => {
    const matches = Array.from(
      value.matchAll(/<h([234])\b[^>]*>([\s\S]*?)<\/h\1>/gi),
      (m) => ({
        level: Number(m[1]),
        text: m[2].replace(/<[^>]*>/g, "").trim(),
      }),
    );
    return matches.filter((h) => h.text).slice(0, 20);
  }, [value]);

  function openDialog(kind: "link" | "images" | "table" | "block") {
    if (!editor) return;
    selection.current = {
      from: editor.state.selection.from,
      to: editor.state.selection.to,
    };
    setError("");
    if (kind === "link") {
      setLinkUrl(editor.getAttributes("link").href || "");
      setLinkText(
        editor.state.doc.textBetween(selection.current.from, selection.current.to, " "),
      );
    }
    setDialog(kind);
  }

  function insertImages(nodes: JSONContent[]) {
    if (!editor || nodes.length === 0) return;
    editor
      .chain()
      .focus()
      .setTextSelection({
        from: Math.min(selection.current.from, editor.state.doc.content.size),
        to: Math.min(selection.current.to, editor.state.doc.content.size),
      })
      .insertContent(nodes.flatMap((node) => [node, { type: "paragraph" }]))
      .run();
    selection.current = {
      from: editor.state.selection.from,
      to: editor.state.selection.to,
    };
  }

  async function uploadPictures() {
    if (!files.length || uploading) return;
    if (
      files.length > 10 ||
      files.some(
        (file) =>
          file.size > 3 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type),
      )
    ) {
      setError("Choose up to 10 JPEG, PNG, GIF or WebP pictures, each 3 MB or smaller.");
      return;
    }
    setUploading(true);
    onBusyChange(true);
    setError("");
    const nodes: JSONContent[] = [];
    const failed: File[] = [];
    try {
      for (const file of files) {
        try {
          const form = new FormData();
          form.append("file", file);
          if (imageAlt.trim()) form.append("altText", imageAlt.trim());
          if (imageCaption.trim()) form.append("caption", imageCaption.trim());
          const response = await fetch("/api/v1/cms/blog-images", {
            method: "POST",
            body: form,
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Upload failed");
          nodes.push({
            type: "image",
            attrs: {
              src: data.url,
              alt:
                imageAlt.trim() ||
                file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
              title: imageCaption.trim() || undefined,
            },
          });
        } catch {
          failed.push(file);
        }
      }
      insertImages(nodes);
      setFiles(failed);
      if (failed.length) {
        setError(
          `Unable to upload ${failed.length} picture(s). Other pictures were inserted.`,
        );
      } else {
        setDialog(null);
        setImageAlt("");
        setImageCaption("");
      }
    } finally {
      setUploading(false);
      onBusyChange(false);
    }
  }

  function insertTableBlock() {
    if (!editor) return;
    const payload = {
      title: tableTitle.trim() || "Educational Table",
      headers: tableHeaders,
      rows: tableRows,
    };
    editor
      .chain()
      .focus()
      .insertContent([
        {
          type: "blogBlock",
          attrs: { kind: "rich-table", tableJson: JSON.stringify(payload) },
        },
        { type: "paragraph" },
      ])
      .run();
    setDialog(null);
  }

  function insertEducationalBlock() {
    if (!editor) return;
    if (blockUrl.trim() && !validLink(blockUrl.trim())) {
      setError("Enter a valid https:// or internal / URL.");
      return;
    }
    const items = blockItemsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      kind: blockKind,
      title: blockTitle.trim(),
      body: blockBody.trim(),
      items,
      url: blockUrl.trim(),
      linkLabel: blockLinkLabel.trim() || blockUrl.trim(),
    };
    editor
      .chain()
      .focus()
      .insertContent([
        {
          type: "blogBlock",
          attrs: { kind: "callout", calloutJson: JSON.stringify(payload) },
        },
        { type: "paragraph" },
      ])
      .run();
    setDialog(null);
  }

  function runFindReplace() {
    if (!findText || !editor) return;
    const currentHtml = editor.getHTML();
    if (!currentHtml.includes(findText)) return;
    const updated = currentHtml.split(findText).join(replaceText);
    editor.commands.setContent(updated, { emitUpdate: true });
    lastValue.current = updated;
    onChange(updated);
  }

  const buttonClass = (active = false) =>
    `rounded-md border p-2 transition-colors disabled:opacity-40 cursor-pointer ${
      active ? "bg-primary text-primary-foreground" : "bg-background hover:bg-accent"
    }`;

  if (!editor) {
    return (
      <p role="status" className="p-4 text-sm text-muted-foreground">
        Loading editor…
      </p>
    );
  }

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-50 bg-background flex flex-col overflow-hidden"
          : "relative"
      }
    >
      <div
        role="toolbar"
        aria-label="Article formatting"
        className="flex flex-wrap items-center gap-1 border-b bg-muted/20 p-2"
      >
        <select
          aria-label="Text style"
          value={
            [1, 2, 3, 4].find((level) => editor.isActive("heading", { level })) ||
            "paragraph"
          }
          onChange={(event) => {
            if (event.target.value === "paragraph") {
              editor.chain().focus().setParagraph().run();
            } else {
              editor
                .chain()
                .focus()
                .setHeading({ level: Number(event.target.value) as 1 | 2 | 3 | 4 })
                .run();
            }
          }}
          className="rounded-md border bg-background p-2 text-xs"
        >
          <option value="paragraph">Normal text</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
          <option value="4">Heading 4</option>
        </select>

        {[
          { label: "Bold", icon: Bold, active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
          { label: "Italic", icon: Italic, active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
          { label: "Underline", icon: Underline, active: editor.isActive("underline"), run: () => editor.chain().focus().toggleUnderline().run() },
          { label: "Strikethrough", icon: Strikethrough, active: editor.isActive("strike"), run: () => editor.chain().focus().toggleStrike().run() },
          { label: "Highlight", icon: Highlighter, active: editor.isActive("highlight"), run: () => editor.chain().focus().toggleHighlight().run() },
          { label: "Bullet list", icon: List, active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
          { label: "Numbered list", icon: ListOrdered, active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
          { label: "Quote", icon: Quote, active: editor.isActive("blockquote"), run: () => editor.chain().focus().toggleBlockquote().run() },
          { label: "Horizontal divider", icon: Minus, active: false, run: () => editor.chain().focus().setHorizontalRule().run() },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            aria-label={item.label}
            title={item.label}
            aria-pressed={item.active}
            onMouseDown={(event) => event.preventDefault()}
            onClick={item.run}
            className={buttonClass(item.active)}
          >
            <item.icon className="h-4 w-4" />
          </button>
        ))}

        <button
          type="button"
          aria-label="Add link"
          title="Add link"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => openDialog("link")}
          className={buttonClass(editor.isActive("link"))}
        >
          <Link2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Remove link"
          title="Remove link"
          disabled={!editor.isActive("link")}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor.chain().focus().unsetLink().run()}
          className={buttonClass()}
        >
          <Unlink className="h-4 w-4" />
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => openDialog("images")}
          className={`${buttonClass()} flex items-center gap-1 text-xs`}
        >
          <ImagePlus className="h-4 w-4" />
          <span>Add pictures</span>
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => openDialog("table")}
          className={`${buttonClass()} flex items-center gap-1 text-xs`}
        >
          <Table2 className="h-4 w-4" />
          <span>+ Table</span>
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => openDialog("block")}
          className={`${buttonClass()} flex items-center gap-1 text-xs`}
        >
          <Blocks className="h-4 w-4" />
          <span>+ Edu Block</span>
        </button>

        <button
          type="button"
          aria-label="Find and replace"
          title="Find & Replace"
          onClick={() => setShowFind((p) => !p)}
          className={buttonClass(showFind)}
        >
          <Search className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Clear formatting"
          title="Clear formatting"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={buttonClass()}
        >
          <Eraser className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Undo"
          title="Undo"
          disabled={!editor.can().undo()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor.chain().focus().undo().run()}
          className={buttonClass()}
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Redo"
          title="Redo"
          disabled={!editor.can().redo()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor.chain().focus().redo().run()}
          className={buttonClass()}
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen writing mode"}
          title={fullscreen ? "Exit fullscreen" : "Fullscreen writing mode"}
          onClick={() => setFullscreen((p) => !p)}
          className={`${buttonClass(fullscreen)} ml-auto`}
        >
          {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>

      {showFind && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/30 px-3 py-2 text-xs">
          <input
            type="text"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder="Find text..."
            className="rounded border bg-background px-2 py-1"
          />
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="Replace with..."
            className="rounded border bg-background px-2 py-1"
          />
          <button
            type="button"
            onClick={runFindReplace}
            className="rounded bg-primary px-2.5 py-1 text-white font-semibold cursor-pointer"
          >
            Replace All
          </button>
          <button
            type="button"
            onClick={() => setShowFind(false)}
            className="ml-auto text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {headingsOutline.length > 0 && (
        <details className="border-b bg-muted/10 px-3 py-1.5 text-[11px]">
          <summary className="cursor-pointer font-semibold text-muted-foreground">
            Heading Outline ({headingsOutline.length} sections)
          </summary>
          <ul className="mt-1.5 flex flex-wrap gap-2">
            {headingsOutline.map((h, i) => (
              <li key={i} className="rounded bg-background border px-2 py-0.5">
                <strong>H{h.level}:</strong> {h.text}
              </li>
            ))}
          </ul>
        </details>
      )}

      {highlightedIssue && (
        <div
          role="status"
          className="m-2.5 flex items-start justify-between gap-2 rounded-lg border border-orange-400 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-950 shadow-xs"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
            <div className="space-y-0.5">
              <p className="font-bold text-orange-800">
                {highlightedIssue.label} — Needs Improvement
              </p>
              <p className="text-orange-900">
                {highlightedIssue.explanation} {highlightedIssue.recommendation}
              </p>
            </div>
          </div>
          {onDismissIssue && (
            <button
              type="button"
              onClick={onDismissIssue}
              className="rounded border border-orange-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-orange-800 hover:bg-orange-100 cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      <div
        className={
          fullscreen
            ? "flex-1 overflow-y-auto overscroll-contain"
            : "h-[460px] sm:h-[520px] overflow-y-auto overscroll-contain"
        }
      >
        <EditorContent editor={editor} />
      </div>

      <p className="border-t px-4 py-2 text-xs text-muted-foreground">
        Select text to format it. Add responsive tables, educational callouts, and images with ALT descriptions directly at your cursor. Use Ctrl/Cmd+B for bold and Ctrl/Cmd+Z to undo.
      </p>

      {dialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="article-insert-title"
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border bg-background p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 id="article-insert-title" className="font-bold">
                {dialog === "link"
                  ? "Add a link"
                  : dialog === "images"
                    ? "Add pictures"
                    : dialog === "table"
                      ? "Insert Responsive Educational Table"
                      : "Insert Educational Content Block"}
              </h3>
              <button
                type="button"
                aria-label="Close insert dialog"
                disabled={uploading}
                onClick={() => setDialog(null)}
                className="cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {dialog === "link" ? (
              <form
                className="space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  const href = linkUrl.trim();
                  if (!validLink(href)) {
                    setError("Enter a valid website, email or telephone link.");
                    return;
                  }
                  const selected = editor.state.doc.textBetween(
                    selection.current.from,
                    selection.current.to,
                    " ",
                  );
                  const chain = editor.chain().focus().setTextSelection(selection.current);
                  if (selected && selected === linkText) {
                    chain.setLink({ href }).run();
                  } else {
                    chain
                      .insertContent({
                        type: "text",
                        text: linkText.trim() || href,
                        marks: [
                          {
                            type: "link",
                            attrs: { href, target: "_blank", rel: "noopener noreferrer" },
                          },
                        ],
                      })
                      .run();
                  }
                  setDialog(null);
                }}
              >
                <label className="block text-sm space-y-1">
                  <span>Text to display</span>
                  <input
                    aria-label="Link text"
                    value={linkText}
                    onChange={(event) => setLinkText(event.target.value)}
                    className="w-full rounded-lg border p-2.5"
                  />
                </label>
                <label className="block text-sm space-y-1">
                  <span>Link address *</span>
                  <input
                    autoFocus
                    aria-label="Link address"
                    required
                    value={linkUrl}
                    onChange={(event) => setLinkUrl(event.target.value)}
                    placeholder="https://example.com or /college/..."
                    className="w-full rounded-lg border p-2.5"
                  />
                </label>
                <button
                  type="submit"
                  className="rounded-lg bg-primary px-4 py-2 text-primary-foreground text-sm font-semibold cursor-pointer"
                >
                  Insert link
                </button>
              </form>
            ) : dialog === "images" ? (
              <div className="space-y-4">
                <label className="block text-sm space-y-1">
                  <span>Picture ALT description (describe visual content)</span>
                  <input
                    aria-label="Picture description"
                    disabled={uploading}
                    value={imageAlt}
                    onChange={(event) => setImageAlt(event.target.value)}
                    placeholder="e.g. Campus auditorium and library facade"
                    className="w-full rounded-lg border p-2.5"
                  />
                </label>
                <label className="block text-sm space-y-1">
                  <span>Caption / Credit note (optional)</span>
                  <input
                    disabled={uploading}
                    value={imageCaption}
                    onChange={(event) => setImageCaption(event.target.value)}
                    placeholder="e.g. Source: Official college media kit"
                    className="w-full rounded-lg border p-2.5"
                  />
                </label>
                <div className="space-y-2 rounded-lg border p-3">
                  <label className="block text-sm font-semibold" htmlFor="article-pictures">
                    Upload from your computer
                  </label>
                  <input
                    id="article-pictures"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploading}
                    onChange={(event) => {
                      setFiles(Array.from(event.target.files || []));
                      setError("");
                    }}
                    className="max-w-full text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Up to 10 pictures at once, each 3 MB or smaller (automatically compressed to WebP where smaller).
                  </p>
                  <button
                    type="button"
                    disabled={uploading || !files.length}
                    onClick={uploadPictures}
                    className="rounded-lg bg-primary px-4 py-2 text-primary-foreground text-sm font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {uploading
                      ? "Uploading pictures…"
                      : `Upload & insert${files.length ? ` (${files.length})` : ""}`}
                  </button>
                </div>
              </div>
            ) : dialog === "table" ? (
              <div className="space-y-4 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {TABLE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setTableTitle(preset.label);
                        setTableHeaders([...preset.headers]);
                        setTableRows(preset.rows.map((r) => [...r]));
                      }}
                      className="rounded-full border px-2.5 py-1 hover:bg-accent cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={tableTitle}
                  onChange={(e) => setTableTitle(e.target.value)}
                  placeholder="Table Title"
                  className="w-full rounded-lg border px-3 py-2 font-semibold"
                />

                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full">
                    <thead className="bg-muted/40">
                      <tr>
                        {tableHeaders.map((h, colIdx) => (
                          <th key={colIdx} className="p-1.5 border-r">
                            <input
                              type="text"
                              value={h}
                              onChange={(e) =>
                                setTableHeaders((prev) =>
                                  prev.map((item, i) => (i === colIdx ? e.target.value : item)),
                                )
                              }
                              className="w-full rounded border bg-background px-2 py-1 font-bold"
                            />
                          </th>
                        ))}
                        <th className="p-1.5 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {tableRows.map((row, rowIdx) => (
                        <tr key={rowIdx} className="border-t">
                          {row.map((cell, colIdx) => (
                            <td key={colIdx} className="p-1.5 border-r">
                              <input
                                type="text"
                                value={cell}
                                onChange={(e) =>
                                  setTableRows((prev) =>
                                    prev.map((r, ri) =>
                                      ri === rowIdx
                                        ? r.map((c, ci) => (ci === colIdx ? e.target.value : c))
                                        : r,
                                    ),
                                  )
                                }
                                className="w-full rounded border bg-background px-2 py-1"
                              />
                            </td>
                          ))}
                          <td className="p-1.5 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setTableRows((prev) => prev.filter((_, ri) => ri !== rowIdx))
                              }
                              className="text-red-600 cursor-pointer"
                              aria-label="Delete row"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap gap-2 justify-between">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setTableRows((prev) => [...prev, tableHeaders.map(() => "")])
                      }
                      className="rounded-lg border px-3 py-1.5 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Row
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTableHeaders((prev) => [...prev, `Column ${prev.length + 1}`]);
                        setTableRows((prev) => prev.map((r) => [...r, ""]));
                      }}
                      className="rounded-lg border px-3 py-1.5 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Column
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={insertTableBlock}
                    className="rounded-lg bg-primary px-4 py-1.5 text-white font-bold cursor-pointer"
                  >
                    Insert Table into Article
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <SelectWithCustom
                  ariaLabel="Educational Block Type"
                  value={blockKind}
                  options={EDUCATIONAL_BLOCK_TYPES.map((b) => ({
                    value: b.kind,
                    label: b.label,
                  }))}
                  onChange={(val) => {
                    const preset = EDUCATIONAL_BLOCK_TYPES.find((b) => b.kind === val);
                    setBlockKind(val);
                    if (preset) {
                      setBlockTitle(preset.defaultTitle);
                      setBlockBody(preset.defaultBody);
                    }
                  }}
                  className="w-full rounded-lg border bg-background px-3 py-2 font-semibold"
                  customPlaceholder="Write custom block type (e.g. Exam Pattern Highlight)..."
                />
                <input
                  type="text"
                  value={blockTitle}
                  onChange={(e) => setBlockTitle(e.target.value)}
                  placeholder="Block Title"
                  className="w-full rounded-lg border px-3 py-2"
                />
                <textarea
                  rows={3}
                  value={blockBody}
                  onChange={(e) => setBlockBody(e.target.value)}
                  placeholder="Main guidance or explanation..."
                  className="w-full rounded-lg border p-2.5"
                />
                <textarea
                  rows={3}
                  value={blockItemsText}
                  onChange={(e) => setBlockItemsText(e.target.value)}
                  placeholder="Optional checklist / bullet points (one per line)"
                  className="w-full rounded-lg border p-2.5"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={blockUrl}
                    onChange={(e) => setBlockUrl(e.target.value)}
                    placeholder="Optional URL (PDF, video, portal)"
                    className="rounded-lg border px-3 py-1.5"
                  />
                  <input
                    type="text"
                    value={blockLinkLabel}
                    onChange={(e) => setBlockLinkLabel(e.target.value)}
                    placeholder="Optional Link Button Label"
                    className="rounded-lg border px-3 py-1.5"
                  />
                </div>
                <button
                  type="button"
                  onClick={insertEducationalBlock}
                  className="w-full rounded-lg bg-primary px-4 py-2 text-white font-bold cursor-pointer"
                >
                  Insert Block into Article
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
