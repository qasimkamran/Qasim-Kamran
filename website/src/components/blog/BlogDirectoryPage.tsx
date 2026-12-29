import Link from "next/link";
import { ViewTransition } from "react";

import {
    type BlogDirectory,
    type BlogNote,
    type DirectoryContents,
} from "@/lib/blog";
import {
    arabicClassName,
    arabicTextProps,
    containsArabic,
} from "@/lib/arabic";

import Breadcrumbs from "./Breadcrumbs";

export default function BlogDirectoryPage({
    directory,
    slug,
}: {
    directory: DirectoryContents;
    slug: string[];
}) {
    const currentName =
        slug.length === 0 ? "Blog" : decodeURIComponent(slug.at(-1) ?? "Blog");
    const isEmpty =
        directory.directories.length === 0 && directory.notes.length === 0;

    return (
        <main className="w-full max-w-4xl px-6 py-12">
            <Breadcrumbs slug={slug} />

            <h1
                className={`mb-8 font-bold capitalize ${containsArabic(currentName) ? "text-[2.3625rem]" : "text-4xl"}`}
                {...arabicTextProps(currentName)}
            >
                {currentName.replaceAll("-", " ")}
            </h1>

            {isEmpty ? (
                <p className="text-neutral-500">This folder is empty.</p>
            ) : (
                <div className="space-y-10">
                    <FolderSection directories={directory.directories} />
                    <NotesSection notes={directory.notes} />
                </div>
            )}
        </main>
    );
}

function FolderSection({ directories }: { directories: BlogDirectory[] }) {
    if (directories.length === 0) {
        return null;
    }

    return (
        <section>
            <h2 className="mb-8 text-xl font-semibold">Folders</h2>

            <div className="border-y border-white/10">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-white/10 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-purple-200 sm:grid-cols-[minmax(0,1fr)_auto_minmax(12rem,auto)]">
                    <span>Name</span>
                    <span>Posts</span>
                    <span className="col-span-2 sm:col-span-1">
                        Last modified
                    </span>
                </div>

                {directories.map((folder) => (
                    <FolderLink
                        key={folder.slug.join("/")}
                        folder={folder}
                    />
                ))}
            </div>
        </section>
    );
}

function FolderLink({ folder }: { folder: BlogDirectory }) {
    return (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-white/10 px-3 py-3 text-white transition-colors hover:bg-white/5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto_minmax(12rem,auto)]">
            <Link
                href={`/blog/${folder.slug.join("/")}`}
                className={`flex min-w-0 items-center gap-3 ${arabicClassName(folder.name, "text-[1.05rem]")}`}
                {...arabicTextProps(folder.name)}
            >
                <svg
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-purple-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.75"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.75 6.75h5l1.5 1.5h10v9.75a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5V6.75Z"
                    />
                </svg>
                <span className="truncate">{folder.name}</span>
            </Link>
            <span className="text-sm text-neutral-400">
                {folder.postCount} {folder.postCount === 1 ? "post" : "posts"}
            </span>
            <span className="col-span-2 text-sm text-neutral-400 sm:col-span-1">
                <time
                    dateTime={folder.latestPost.date}
                >
                    {folder.latestPost.date}
                </time>
            </span>
        </div>
    );
}

function NotesSection({ notes }: { notes: BlogNote[] }) {
    if (notes.length === 0) {
        return null;
    }

    return (
        <section>
            <h2 className="mb-8 text-xl font-semibold">Notes</h2>

            <div className="space-y-8">
                {notes.map((note) => (
                    <NoteCard key={note.slug.join("/")} note={note} />
                ))}
            </div>
        </section>
    );
}

function NoteCard({ note }: { note: BlogNote }) {
    return (
        <article className="text-white">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Link
                    href={`/blog/${note.slug.join("/")}`}
                    className={`font-semibold hover:underline ${containsArabic(note.title) ? "text-[1.3125rem]" : "text-xl"}`}
                    {...arabicTextProps(note.title)}
                >
                    <ViewTransition
                        name={`blog-note-title-${note.slug.join("-")}`}
                        share="blog-note-title"
                    >
                        <span className="inline-block max-w-full">
                            {note.title}
                        </span>
                    </ViewTransition>
                </Link>

                <TagList tags={note.tags} />
            </div>

            {note.description && (
                <div className="mt-4 border-t border-white/10 pt-3">
                    <p
                        className={`text-purple-100 ${arabicClassName(note.description, "text-[1.05rem]")}`}
                        {...arabicTextProps(note.description)}
                    >
                        {note.description}
                    </p>
                </div>
            )}
        </article>
    );
}

function TagList({ tags }: { tags: string[] }) {
    if (tags.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
                <span
                    key={tag}
                    className={`rounded-full bg-[#3a1a57] px-2 py-1 text-white ${containsArabic(tag) ? "text-[0.7875rem]" : "text-xs"}`}
                    {...arabicTextProps(tag)}
                >
                    {tag}
                </span>
            ))}
        </div>
    );
}
