import { Fragment } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import policy from "../content/wakeearly-privacy.json";
import AnimationTitle from "../Home/AnimationTitle";
import { usePageMeta } from "../lib/usePageMeta";

/** Public path of this page. The Play Console privacy policy URL is the site address + this. */
const WAKEEARLY_PRIVACY_PATH = "/wakeearly/privacy";

type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; columns: string[]; rows: string[][] };

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * Text with `{{email}}` placeholders and `[label](url)` links, as used in the
 * policy data file. https links open in a new tab; mailto links do not.
 */
function inline(raw: string): ReactNode[] {
  const text = raw.replace(/\{\{email\}\}/g, policy.email);
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const [whole, label, url] = m;
    if (m.index > last) out.push(text.slice(last, m.index));
    const external = url.startsWith("https://");
    out.push(
      <a
        key={m.index}
        href={url}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="underline underline-offset-2 hover:text-black dark:hover:text-white"
      >
        {label}
      </a>
    );
    last = m.index + whole.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.map((node, i) => <Fragment key={i}>{node}</Fragment>);
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "p":
      return (
        <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
          {inline(block.text)}
        </p>
      );
    case "ul":
      return (
        <ul className="list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300 leading-relaxed marker:text-gray-400">
          {block.items.map(item => (
            <li key={item}>{inline(item)}</li>
          ))}
        </ul>
      );
    case "table":
      return (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 dark:bg-white/5 text-gray-500 dark:text-gray-400">
              <tr>
                {block.columns.map(c => (
                  <th key={c} scope="col" className="px-4 py-3 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-white/10 text-gray-700 dark:text-gray-300">
              {block.rows.map(row => (
                <tr key={row[0]}>
                  <th
                    scope="row"
                    className="px-4 py-3 font-medium align-top text-black dark:text-white"
                  >
                    {row[0]}
                  </th>
                  {row.slice(1).map((cell, i) => (
                    <td key={i} className="px-4 py-3 align-top">
                      {inline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export default function WakeEarlyPrivacy() {
  usePageMeta({
    title: policy.title,
    description: policy.description,
    path: WAKEEARLY_PRIVACY_PATH,
  });

  return (
    <div className="min-h-screen bg-white dark:bg-dark-bg text-black dark:text-white">
      <div className="w-full px-4 sm:px-6 md:px-12 py-6 sm:py-8 flex items-center justify-between">
        <Link
          to="/"
          className="text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition"
        >
          ← Back home
        </Link>
        <ThemeToggle />
      </div>

      <main className="max-w-3xl mx-auto px-6 pb-24">
        <AnimationTitle title="WakeEarly" />
        <h1 className="mt-8 text-center text-2xl sm:text-3xl font-semibold">
          Privacy Policy
        </h1>

        <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 p-4 text-sm">
          <div>
            <dt className="text-gray-500 dark:text-gray-400">App</dt>
            <dd>
              {policy.app.name} for {policy.app.platform}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Package name</dt>
            <dd className="font-mono break-all">{policy.app.packageName}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Applies to</dt>
            <dd>{policy.app.appliesTo}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Last updated</dt>
            <dd>{policy.lastUpdated}</dd>
          </div>
        </dl>

        <p className="mt-8 text-gray-700 dark:text-gray-300 leading-relaxed">
          {policy.intro}
        </p>

        <section
          aria-labelledby="summary-heading"
          className="mt-8 rounded-xl border border-gray-300 dark:border-white/20 p-5"
        >
          <h2 id="summary-heading" className="text-lg font-semibold mb-3">
            At a glance
          </h2>
          <ul className="list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300 leading-relaxed marker:text-gray-400">
            {policy.summary.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <nav aria-label="Contents" className="mt-10">
          <h2 className="text-sm font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3">
            Contents
          </h2>
          <ol className="list-decimal pl-6 space-y-1 text-sm text-gray-600 dark:text-gray-400 sm:columns-2">
            {policy.sections.map(s => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="hover:text-black dark:hover:text-white underline-offset-2 hover:underline"
                >
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-12 space-y-12">
          {policy.sections.map(s => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-heading`}
              className="scroll-mt-8"
            >
              <h2 id={`${s.id}-heading`} className="text-xl font-semibold mb-4">
                {s.heading}
              </h2>
              <div className="space-y-4">
                {(s.blocks as Block[]).map((b, i) => (
                  <BlockView key={i} block={b} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
