import React, { useEffect, useRef, useState } from "react";
import { Terminal as XTerm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { Database, Github, CircleHelp, Trash2, Maximize2, Zap, Timer, Users } from "lucide-react";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8765";

export default function App() {
  const terminalHost = useRef(null);
  const terminal = useRef(null);
  const socket = useRef(null);
  const inputBuffer = useRef("");
  const [status, setStatus] = useState("connecting");

  useEffect(() => {
    const term = new XTerm({
      cursorBlink: true,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      fontSize: 15,
      theme: { background: "#05070c", foreground: "#e6edf7", cursor: "#f3f6ff",
        green: "#39e879", blue: "#8ab4ff", red: "#ff5868" }
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(terminalHost.current);
    fit.fit();
    terminal.current = term;

    term.writeln("\x1b[1;32mpyredis terminal\x1b[0m");
    term.writeln("Connecting to WebSocket bridge: " + WS_URL);
    term.writeln("Type a command when connected. Try PING.");
    term.write("\r\n\x1b[32mpyredis> \x1b[0m");

    let ws;
    try {
      ws = new WebSocket(WS_URL);
      socket.current = ws;
      ws.onopen = () => {
        setStatus("connected");
        term.writeln("\r\n\x1b[32mConnected to bridge.\x1b[0m");
        term.write("\x1b[32mpyredis> \x1b[0m");
      };
      ws.onmessage = (event) => {
        const output = typeof event.data === "string" ? event.data : "[Received non-text response]";
        term.writeln("\r\n" + output.replace(/\r?\n/g, "\r\n"));
        term.write("\x1b[32mpyredis> \x1b[0m");
      };
      ws.onerror = () => setStatus("error");
      ws.onclose = () => setStatus("disconnected");
    } catch {
      setStatus("error");
    }

    term.onData((data) => {
      if (data === "\r") {
        term.write("\r\n");
        const command = inputBuffer.current.trim();
        inputBuffer.current = "";
        if (command.toLowerCase() === "clear") {
          term.clear();
          term.write("\x1b[32mpyredis> \x1b[0m");
          return;
        }
        if (!command) {
          term.write("\x1b[32mpyredis> \x1b[0m");
          return;
        }
        if (socket.current?.readyState === WebSocket.OPEN) {
          socket.current.send(command);
        } else {
          term.writeln("\x1b[31mNot connected. Is the WebSocket bridge running?\x1b[0m");
          term.write("\x1b[32mpyredis> \x1b[0m");
        }
      } else if (data === "\u007f") {
        if (inputBuffer.current.length) {
          inputBuffer.current = inputBuffer.current.slice(0, -1);
          term.write("\b \b");
        }
      } else if (data >= " " && data <= "~") {
        inputBuffer.current += data;
        term.write(data);
      }
    });

    const onResize = () => fit.fit();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      ws?.close();
      term.dispose();
    };
  }, []);

  const sendQuickCommand = (command) => {
    if (socket.current?.readyState === WebSocket.OPEN) {
      terminal.current?.writeln(command);
      socket.current.send(command);
    } else {
      terminal.current?.writeln("\r\n\x1b[31mBridge is not connected.\x1b[0m");
    }
  };

  const clearTerminal = () => {
    terminal.current?.clear();
    terminal.current?.write("\x1b[32mpyredis> \x1b[0m");
    inputBuffer.current = "";
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Database size={24}/></span><span>py<span className="accent">redis</span></span></a>
        <nav><a href="#overview">Overview</a><a href="#features">Features</a><a className="active" href="#demo">Live Demo</a><a href="#performance">Performance</a></nav>
        <a className="github" href="https://github.com" target="_blank" rel="noreferrer"><Github size={17}/> View on GitHub</a>
      </header>

      <main className="main-content" id="overview">
        <section className="hero">
          <div>
            <p className="eyebrow">A REDIS-INSPIRED DATABASE, BUILT FROM SCRATCH</p>
            <h1>try <span className="accent">pyredis</span> live.</h1>
            <p className="subtitle">Explore an in-memory database powered by a Python TCP server and RESP.</p>
          </div>
          <div className={`connection ${status}`}><span className="dot"/><div><strong>{status === "connected" ? "Bridge connected" : status === "connecting" ? "Connecting…" : status === "error" ? "Connection error" : "Disconnected"}</strong><small>{WS_URL}</small></div></div>
        </section>

        <section className="demo-window" id="demo">
          <div className="window-bar">
            <div className="window-title"><span className="traffic"><i/><i/><i/></span><span className="prompt-icon">›_</span> pyredis terminal</div>
            <div className="window-actions">
              <button onClick={clearTerminal}><Trash2 size={15}/> Clear</button>
              <button title="Enter clear to clear the terminal"><CircleHelp size={15}/> Help</button>
              <button title="Terminal panel"><Maximize2 size={15}/></button>
            </div>
          </div>
          <div className="demo-body">
            <div className="terminal-panel"><div className="terminal-host" ref={terminalHost}/></div>
            <aside className="side-panel" id="features">
              <div className="side-heading"><Database size={26}/><h2>About this demo</h2></div>
              <p>A Redis-inspired in-memory database implemented in Python. Commands travel through a WebSocket bridge and are forwarded to the TCP/RESP server.</p>
              <ul className="feature-list"><li>Strings, Lists, Sets, Hashes</li><li>TTL &amp; Expiration</li><li>AOF Persistence</li><li>LRU Eviction</li><li>Transactions &amp; Pub/Sub</li></ul>
              <div className="quick-area"><h3>Quick commands</h3><div className="quick-buttons">
                {["PING", "SET demo hello", "GET demo", "INFO", "DBSIZE"].map(c => <button key={c} onClick={() => sendQuickCommand(c)}>{c}</button>)}
              </div></div>
              <p className="hint">Quick commands require an active bridge connection.</p>
            </aside>
          </div>
        </section>

        <section className="metrics" id="performance">
          <div className="metric-intro"><Zap/><div><strong>To understand from building actual redis.</strong><span>Small, understandable, extensible.</span></div></div>
          <div className="metric"><Timer/><div><strong>RESP2</strong><span>Wire protocol</span></div></div>
          <div className="metric"><Database/><div><strong>Python</strong><span>Backend runtime</span></div></div>
          <div className="metric"><Users/><div><strong>Multi-client</strong><span>TCP server</span></div></div>
        </section>
        <footer>pyredis · Educational project · Performance figures will be added after benchmarking.</footer>
      </main>
    </div>
  );
}
