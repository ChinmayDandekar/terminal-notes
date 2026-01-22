"use client";

import { useRef } from "react";
import { TerminalNav } from "./TerminalNav";
import { TerminalOutput } from "./TerminalOutput";
import TerminalInput from "./TerminalInput";
import TerminalHeader from "./TerminalHeader";

export default function Terminal() {
    const inputRef = useRef<HTMLInputElement>(null)

    return (
        <div className="w-full min-h-screen h-full bg-neutral-900 text-green-400 font-mono rounded-lg shadow-xl" onClick={() => inputRef.current?.focus()}>
            <TerminalNav />
            <TerminalHeader />
            {/* <TerminalOutput /> */}
            <TerminalInput />
        </div>
    );
}
