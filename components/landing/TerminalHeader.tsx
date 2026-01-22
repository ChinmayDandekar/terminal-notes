
const TerminalHeader = () => {
    return (
        <div className="font-mono text-green-400 mb-6 select-none p-5">
            <pre className="leading-none text-sm md:text-base">
{`
 ██████╗ █████╗ ██████╗ ███████╗████████╗
██╔════╝██╔══██╗██╔══██╗██╔════╝╚══██╔══╝
██║     ███████║██████╔╝█████╗     ██║   
██║     ██╔══██║██╔══██╗██╔══╝     ██║   
╚██████╗██║  ██║██║  ██║███████╗   ██║   
 ╚═════╝╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝   ╚═╝   
`}
            </pre>

            <p className="text-green-500/60 mt-2 text-sm">
                Local-first, keyboard-driven notes.
            </p>
        </div>
    )
}

export default TerminalHeader