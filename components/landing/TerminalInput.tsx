"use client";

import { useTerminalInput } from "@/hooks/useTerminalInput";
import { useEffect, useRef, useState } from "react";





function Cursor({ blinking }: { blinking: boolean }) {
    return (
        <span
            className={`inline-block w-[0.6ch] h-5 bg-green-400 align-middle ${blinking ? "animate-terminal-blink" : ""
                }`}
        />
    );
}

export default function TerminalInput() {
    const {
        output,
        value,
        ghostText,
        cursorIndex,
        isBlinking,
        inputRef,
        focus,
        onKeyDown,
    } = useTerminalInput();

    const containerRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const [autoScroll, setAutoScroll] = useState(true);




    const onScroll = () => {
        const el = containerRef.current;
        if (!el) return;

        const isNearBottom =
            el.scrollHeight - el.scrollTop - el.clientHeight < 40;

        setAutoScroll(isNearBottom);
    };


    useEffect(() => {
        if (!autoScroll) return;
        bottomRef.current?.scrollIntoView({ behavior: output.length > 50 ? "auto" : "smooth" })
    }, [output, autoScroll]);

    return (
        <div
            ref={containerRef}
            onClick={focus}
            onScroll={onScroll}
            className="bg-bla ck  text-green-400 font-mono p-4 rounded-lg cursor-text flex flex-col "
        >
            {output.map((line, i) => {
                switch (line.type) {
                    case "ascii":
                        return (
                            <pre
                                key={i}
                                className="whitespace-pre leading-none text-green-400 mb-2"
                            >
                                {line.content}
                            </pre>
                        );

                    case "input":
                        return (
                            <div key={i} className="text-green-400 mb-1">
                                <span className="text-green-500">{"> "}</span>
                                {line.content}
                            </div>
                        );

                    default:
                        return (
                            <pre key={i} className="text-gray-500/80 mb-1">
                                {line.content}
                            </pre>
                        );
                }
            })}
            {/* hidden input */}
            <input
                ref={inputRef}
                autoFocus
                onKeyDown={onKeyDown}
                className="absolute opacity-0 pointer-events-none"
            />
            <div className="flex gap-1">

                <h2 className="font-medium">C:\User\Notes ~ % </h2>

                {/* rendered terminal line */}
                <div className="whitespace-pre">
                    {value.slice(0, cursorIndex)}
                    <Cursor blinking={isBlinking} />
                    {value.slice(cursorIndex)}
                </div>

                {/* ghost text */}
                {cursorIndex === value.length && ghostText && (
                    <span className="text-green-400/30 animate-[ghost-fade_120ms_ease-out] -ml-1">
                        {ghostText}
                    </span>
                )}
            </div>

            {/* scroll anchor */}
            <div ref={bottomRef} />

            {!autoScroll && (<div className="text-xs text-gray-500">↓ new output</div>)
            }
        </div>
    );
}
