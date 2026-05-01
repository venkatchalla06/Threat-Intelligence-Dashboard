"use client";
import { useCallback, useMemo } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Globe, Server, Hash, AlertTriangle, File as FileIcon } from "lucide-react";

interface IOCGraphProps {
  indicator: string;
  verdict: string;
  rawJson: any;
}

export default function IOCGraph({ indicator, verdict, rawJson }: IOCGraphProps) {
  const initialNodes: Node[] = [];
  const initialEdges: Edge[] = [];

  // Central Node
  initialNodes.push({
    id: "center",
    position: { x: 400, y: 300 },
    data: {
      label: (
        <div className="flex flex-col items-center p-2 min-w-[120px]">
          <div className={`p-2 rounded-full mb-2 ${verdict === "malicious" ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"}`}>
            {verdict === "malicious" ? <AlertTriangle size={24} /> : <Globe size={24} />}
          </div>
          <span className="font-bold text-sm text-slate-800 break-all text-center">{indicator}</span>
          <span className="text-[10px] uppercase text-slate-400 font-bold tracking-widest mt-1">{verdict}</span>
        </div>
      ),
    },
    style: {
      background: "white",
      border: verdict === "malicious" ? "2px solid #ef4444" : "2px solid #3b82f6",
      borderRadius: "12px",
      boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    },
  });

  // Basic Parsing logic to extract related nodes from VT/AbuseIPDB/ThreatFox json
  let nodeIndex = 1;

  const addNode = (id: string, label: string, type: "ip" | "domain" | "hash" | "file", angle: number, distance: number) => {
    const x = 400 + Math.cos(angle) * distance;
    const y = 300 + Math.sin(angle) * distance;
    
    let Icon = Server;
    if (type === "domain") Icon = Globe;
    if (type === "hash") Icon = Hash;
    if (type === "file") Icon = FileIcon;

    initialNodes.push({
      id,
      position: { x, y },
      data: {
        label: (
          <div className="flex items-center gap-2 p-1">
            <Icon size={14} className="text-slate-500" />
            <span className="text-xs font-medium text-slate-700 max-w-[150px] truncate" title={label}>{label}</span>
          </div>
        )
      },
      style: {
        background: "white",
        border: "1px solid #cbd5e1",
        borderRadius: "8px",
        padding: "4px",
      }
    });

    initialEdges.push({
      id: `edge-${id}`,
      source: "center",
      target: id,
      animated: true,
      style: { stroke: "#94a3b8", strokeWidth: 1.5 },
      markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8" },
    });
    nodeIndex++;
  };

  // Example extraction (adjust based on actual rawJson structures)
  if (rawJson?.virusTotal?.data?.attributes?.last_dns_records) {
    const records = rawJson.virusTotal.data.attributes.last_dns_records.slice(0, 5);
    records.forEach((rec: any, i: number) => {
      if (rec.value) {
        addNode(`vt-dns-${i}`, rec.value, "ip", (Math.PI * 2 * i) / records.length, 250);
      }
    });
  }

  if (rawJson?.urlHaus?.payloads) {
    const payloads = rawJson.urlHaus.payloads.slice(0, 5);
    payloads.forEach((p: any, i: number) => {
      addNode(`uh-hash-${i}`, p.response_md5, "hash", Math.PI + (Math.PI * 2 * i) / payloads.length, 200);
    });
  }
  
  if (initialNodes.length === 1 && rawJson?.abuseIpDb?.data?.domain) {
     addNode("abuse-domain", rawJson.abuseIpDb.data.domain, "domain", 0, 200);
  }

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  return (
    <div className="h-[600px] w-full rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        attributionPosition="bottom-right"
      >
        <Background gap={16} size={1} color="#cbd5e1" />
        <Controls />
      </ReactFlow>
    </div>
  );
}
