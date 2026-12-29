import Image from "next/image";
import Link from "next/link";

import { assetUrl } from "@/lib/assets";
import { toAssetFilenameStem } from "@/lib/assetNames";
import type { Role, WorkCompetency } from "@/lib/workCompetencies";

function parseMonthYear(value: string): Date | null {
    if (value.toLowerCase() === "present") return null;
    const parsed = new Date(`${value} 1`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toDateTime(value: string): string | undefined {
    if (value.toLowerCase() === "present") return undefined;
    const date = parseMonthYear(value);
    if (!date) return undefined;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
}

function getCompanyDateRange(roles: Role[]): { start: string; end: string } {
    let earliestStart: { value: string; time: number } | null = null;
    let latestEnd: { value: string; time: number } | null = null;

    for (const role of roles) {
        const startDate = parseMonthYear(role.startDate);
        const startTime = startDate
            ? startDate.getTime()
            : Number.POSITIVE_INFINITY;
        if (!earliestStart || startTime < earliestStart.time) {
            earliestStart = { value: role.startDate, time: startTime };
        }

        const isPresent = role.endDate.toLowerCase() === "present";
        const endDate = parseMonthYear(role.endDate);
        const endTime = isPresent
            ? Number.POSITIVE_INFINITY
            : endDate
              ? endDate.getTime()
              : Number.NEGATIVE_INFINITY;
        if (!latestEnd || endTime > latestEnd.time) {
            latestEnd = {
                value: role.endDate,
                time: endTime,
            };
        }
    }

    return {
        start: earliestStart?.value ?? "",
        end: latestEnd?.value ?? "",
    };
}

export default function CompanyCard({
    competency,
}: {
    competency: WorkCompetency;
}) {
    const dateRange = getCompanyDateRange(competency.roles);

    return (
        <article className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-lg shadow-black/10 sm:p-7">
            <header className="mb-4">
                <p className="mb-4 inline-flex flex-wrap items-center gap-1.5 rounded-full border border-purple-400/25 bg-purple-400/10 px-3 py-1 text-xs font-medium tracking-wide text-purple-100">
                    <time dateTime={toDateTime(dateRange.start)}>
                        {dateRange.start}
                    </time>
                    <span aria-hidden="true" className="text-purple-300/60">
                        –
                    </span>
                    <span className="sr-only"> to </span>
                    <time dateTime={toDateTime(dateRange.end)}>
                        {dateRange.end}
                    </time>
                </p>
                <h2 className="text-2xl font-semibold text-white sm:text-3xl">
                    {competency.company}
                </h2>
            </header>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <section aria-labelledby={`roles-${slugify(competency.company)}`}>
                        <h3
                            id={`roles-${slugify(competency.company)}`}
                            className="mb-4 text-sm font-semibold uppercase tracking-wider text-purple-200"
                        >
                            Roles
                        </h3>
                        <ol className="relative m-0 list-none p-0">
                            {competency.roles.map((role, index) => {
                                const isLast =
                                    index === competency.roles.length - 1;
                                const isCurrent =
                                    role.endDate.toLowerCase() === "present";
                                return (
                                    <li
                                        key={`${role.title}-${role.startDate}`}
                                        className={`relative pl-8 ${
                                            isLast ? "" : "pb-5"
                                        }`}
                                    >
                                        {!isLast && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute bottom-0 left-[7px] top-5 w-0.5 rounded-full bg-gradient-to-b from-purple-400/55 to-purple-400/15"
                                            />
                                        )}
                                        <span
                                            aria-hidden="true"
                                            className={`absolute left-0 top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                                                isCurrent
                                                    ? "border-purple-200 bg-purple-400/30 shadow-[0_0_0_4px_rgba(168,85,247,0.18)]"
                                                    : "border-purple-300/70 bg-[#2a123f]"
                                            }`}
                                        >
                                            <span
                                                className={`rounded-full ${
                                                    isCurrent
                                                        ? "h-2 w-2 bg-purple-100"
                                                        : "h-1.5 w-1.5 bg-purple-300/90"
                                                }`}
                                            />
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="absolute left-4 top-3.5 h-px w-4 bg-gradient-to-r from-purple-400/45 to-transparent"
                                        />
                                        <RoleDetails role={role} />
                                    </li>
                                );
                            })}
                        </ol>
                    </section>

                    <div className="space-y-8">
                        <section
                            aria-labelledby={`stack-${slugify(competency.company)}`}
                        >
                            <h3
                                id={`stack-${slugify(competency.company)}`}
                                className="mb-4 text-sm font-semibold uppercase tracking-wider text-purple-200"
                            >
                                Stack
                            </h3>
                            <ul className="flex flex-wrap gap-3">
                                {competency.stack.map((technology) => (
                                    <li
                                        key={technology}
                                        className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/10 p-2"
                                        title={technology}
                                    >
                                        <Image
                                            src={assetUrl(
                                                `icons/${toAssetFilenameStem(technology)}.png`,
                                            )}
                                            alt={`${technology} icon`}
                                            width={40}
                                            height={40}
                                            className="h-8 w-8 object-contain"
                                        />
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <section
                            aria-labelledby={`domain-${slugify(competency.company)}`}
                        >
                            <h3
                                id={`domain-${slugify(competency.company)}`}
                                className="mb-4 text-sm font-semibold uppercase tracking-wider text-purple-200"
                            >
                                Domain
                            </h3>
                            <p className="text-base text-purple-100">
                                {competency.domain}
                            </p>
                        </section>
                    </div>
            </div>

                {competency.notes.length > 0 && (
                    <section
                        aria-labelledby={`notes-${slugify(competency.company)}`}
                        className="mt-8 border-t border-white/10 pt-8"
                    >
                        <h3
                            id={`notes-${slugify(competency.company)}`}
                            className="mb-4 text-sm font-semibold uppercase tracking-wider text-purple-200"
                        >
                            Competencies
                        </h3>

                        <div className="grid gap-3 sm:grid-cols-2">
                            {competency.notes.map((note) => (
                                <Link
                                    key={note.slug.join("/")}
                                    href={`/blog/${note.slug.join("/")}`}
                                    className="rounded-lg bg-[#2a123f] p-4 font-semibold text-white transition-colors hover:bg-[#3a1a57]"
                                >
                                    {note.title}
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
        </article>
    );
}

function RoleDetails({ role }: { role: Role }) {
    return (
        <div>
            <h4 className="text-base font-semibold text-white sm:text-lg">
                {role.title}
            </h4>
            <p className="mt-2 inline-flex flex-wrap items-center gap-1.5 text-xs text-purple-200/80 sm:text-sm">
                <time dateTime={toDateTime(role.startDate)}>
                    {role.startDate}
                </time>
                <span aria-hidden="true" className="text-purple-300/60">
                    –
                </span>
                <span className="sr-only"> to </span>
                <time dateTime={toDateTime(role.endDate)}>{role.endDate}</time>
            </p>
        </div>
    );
}

function slugify(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
