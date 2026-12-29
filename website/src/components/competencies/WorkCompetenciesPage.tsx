import type { WorkCompetency } from "@/lib/workCompetencies";

import CompanyCard from "./CompanyCard";

export default function WorkCompetenciesPage({
    competencies,
}: {
    competencies: WorkCompetency[];
}) {
    return (
        <main className="w-full max-w-4xl px-6 py-12">
            <h1 className="mb-12 text-4xl font-bold">Work Competencies</h1>

            <div className="relative">
                <div
                    aria-hidden="true"
                    className="absolute bottom-2 left-[9px] top-2 w-0.5 rounded-full bg-gradient-to-b from-purple-400/60 via-purple-400/30 to-purple-400/5"
                />
                <ol className="m-0 list-none p-0">
                    {competencies.map((competency, index) => (
                    <li
                        key={competency.company}
                        className={`group relative pl-10 sm:pl-12 ${
                            index === competencies.length - 1 ? "" : "pb-12"
                        }`}
                    >
                        <span
                            aria-hidden="true"
                            className="absolute left-0 top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-purple-300/80 bg-[#2a123f] shadow-[0_0_0_4px_rgba(168,85,247,0.15)] transition-shadow group-hover:shadow-[0_0_0_6px_rgba(168,85,247,0.22)]"
                        >
                            <span className="h-2 w-2 rounded-full bg-purple-300" />
                        </span>
                        <span
                            aria-hidden="true"
                            className="absolute left-5 top-3.5 h-px w-5 bg-gradient-to-r from-purple-400/50 to-transparent sm:w-7"
                        />
                        <CompanyCard competency={competency} />
                    </li>
                    ))}
                </ol>
            </div>
        </main>
    );
}
