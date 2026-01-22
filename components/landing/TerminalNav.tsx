"use client"

export function TerminalNav() {
    return (
        <div className="flex items-center gap-2 px-4 py-2 bg-neutral-800 rounded-t-lg sticky top-0">
            <span className="h-3 w-3 bg-red-500 rounded-full" />
            <span className="h-3 w-3 bg-yellow-500 rounded-full" />
            <span className="h-3 w-3 bg-green-500 rounded-full" />
            <p className="ml-4 text-sm text-neutral-400">terminal-notes</p>
        </div>
    );
}
