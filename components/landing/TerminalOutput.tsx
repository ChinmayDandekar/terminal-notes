export function TerminalOutput() {
    return (
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
            <p>$ help</p>
            <p className="text-neutral-400">Available commands: new, list, open...</p>
        </div>
    );
}