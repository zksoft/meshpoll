import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "createPoll", type: "function", stateMutability: "nonpayable", inputs: [{ name: "question", type: "string" }, { name: "optA", type: "string" }, { name: "optB", type: "string" }, { name: "endAt", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "choiceA", type: "bool" }], outputs: [] },
  { name: "getPoll", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "creator", type: "address" }, { name: "question", type: "string" }, { name: "optA", type: "string" }, { name: "optB", type: "string" }, { name: "votesA", type: "uint256" }, { name: "votesB", type: "uint256" }, { name: "endAt", type: "uint256" }] },
  { name: "totalPolls", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "getMyPolls", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: "#f472b6" },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? "#f472b6" : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: "#f472b6", color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};
function PollCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPoll", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const [, question, optA, optB, votesA, votesB, endAt] = data as [string, string, string, string, bigint, bigint, bigint];
  const ended = Date.now() / 1000 >= Number(endAt);
  const total = votesA + votesB;
  const pctA = total > 0n ? Number(votesA * 100n / total) : 50;
  return (
    <div style={s.card}>
      <div style={{ fontWeight: 700, marginBottom: 12 }}>🗳️ {question}</div>
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}><span>{optA}</span><span>{votesA.toString()} votes</span></div>
        <div style={{ height: 6, background: "#1e2533", borderRadius: 3 }}><div style={{ width: pctA + "%", height: "100%", background: "#f472b6", borderRadius: 3 }} /></div>
      </div>
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}><span>{optB}</span><span>{votesB.toString()} votes</span></div>
        <div style={{ height: 6, background: "#1e2533", borderRadius: 3 }}><div style={{ width: (100 - pctA) + "%", height: "100%", background: "#94a3b8", borderRadius: 3 }} /></div>
      </div>
      {!ended && <div style={{ display: "flex", gap: 8 }}>
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [id, true] })} disabled={isPending || isLoading}>{optA}</button>
        <button style={{ ...s.btn, background: "#1e2533", color: "#e2e8f0", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [id, false] })} disabled={isPending || isLoading}>{optB}</button>
      </div>}
      {ended && <div style={{ fontSize: 12, color: "#64748b" }}>Poll ended</div>}
    </div>
  );
}
export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"browse" | "mine" | "create">("browse");
  const [form, setForm] = useState({ question: "", optA: "", optB: "", endDate: "" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myPolls } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyPolls" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPolls" });
  const allIds = total ? Array.from({ length: Number(total) }, (_, i) => BigInt(i)) : [];
  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🗳️ MeshPoll</div><div style={{ fontSize: 13, color: "#64748b" }}>On-chain polling • {total?.toString() ?? 0} polls</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to vote or create polls</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "browse")} onClick={() => setTab("browse")}>Browse</button>
            <button style={s.tab(tab === "mine")} onClick={() => setTab("mine")}>Mine</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create</button>
          </div>
          {tab === "browse" && <div>{allIds.length ? [...allIds].reverse().map(id => <PollCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No polls yet</div>}</div>}
          {tab === "mine" && <div>{(myPolls as bigint[])?.length ? (myPolls as bigint[]).map(id => <PollCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No polls created</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create Poll</div>
              <label style={s.label}>Question</label>
              <input style={s.input} value={form.question} onChange={e => setForm({ ...form, question: e.target.value })} placeholder="Your question..." />
              <label style={s.label}>Option A</label>
              <input style={s.input} value={form.optA} onChange={e => setForm({ ...form, optA: e.target.value })} placeholder="Yes / For / Option A" />
              <label style={s.label}>Option B</label>
              <input style={s.input} value={form.optB} onChange={e => setForm({ ...form, optB: e.target.value })} placeholder="No / Against / Option B" />
              <label style={s.label}>End Date</label>
              <input type="datetime-local" style={s.input} value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
              <button style={{ ...s.btn, opacity: isPending || confirming ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createPoll", args: [form.question, form.optA, form.optB, BigInt(Math.floor(new Date(form.endDate).getTime() / 1000))] })} disabled={isPending || confirming}>{isPending || confirming ? "Creating..." : "Create Poll 🗳️"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
