"use client";

import { useState } from "react";
import { Badge } from "@/components/Badge";
import { CopyButton } from "@/components/CopyButton";
import { showToast } from "@/components/Toast";

interface ApiKey {
  id: string;
  name: string;
  key_preview: string;
  environment: "LIVE" | "TEST";
  created_at: string;
  last_used?: string;
}

export default function KeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyEnv, setNewKeyEnv] = useState<"LIVE" | "TEST">("LIVE");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  const createKey = async () => {
    if (!newKeyName.trim()) return;
    setCreating(true);
    try {
      const sessionCookie = document.cookie
        .split("; ")
        .find((c) => c.startsWith("ag_user_id="));
      const userId = sessionCookie?.split("=")[1] ?? "";

      const res = await fetch(`${api}/v1/keys`, {
        method: "POST",
        headers: {
          Authorization: `Bearer session:${userId}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: newKeyName, environment: newKeyEnv }),
      });
      const { data, error } = await res.json();
      if (error) {
        showToast(error.message, "error");
        return;
      }
      setRevealedKey(data.key);
      setKeys((prev) => [
        {
          id: data.id,
          name: data.name,
          key_preview: data.key_preview,
          environment: data.environment,
          created_at: data.created_at,
        },
        ...prev,
      ]);
      setNewKeyName("");
      showToast("API key created", "success");
    } catch {
      showToast("Failed to create key", "error");
    } finally {
      setCreating(false);
    }
  };

  const revokeKey = async (id: string) => {
    try {
      const sessionCookie = document.cookie
        .split("; ")
        .find((c) => c.startsWith("ag_user_id="));
      const userId = sessionCookie?.split("=")[1] ?? "";

      await fetch(`${api}/v1/keys/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer session:${userId}` },
      });
      setKeys((prev) => prev.filter((k) => k.id !== id));
      showToast("Key revoked", "success");
    } catch {
      showToast("Failed to revoke key", "error");
    }
  };

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-[#111] mb-8">API Keys</h1>

      {/* Revealed key */}
      {revealedKey && (
        <div className="bg-white border-2 border-[#F6821F] rounded-xl p-6 mb-6">
          <p className="text-sm font-medium text-[#F6821F] mb-2">
            Store this key now. It will not be shown again.
          </p>
          <div className="flex items-center gap-3">
            <code className="flex-1 text-sm bg-orange-50 px-4 py-2.5 rounded-lg font-mono break-all">
              {revealedKey}
            </code>
            <CopyButton text={revealedKey} />
          </div>
          <button
            onClick={() => setRevealedKey(null)}
            className="mt-3 text-xs text-[#6b7280] hover:text-[#111] transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Create form */}
      <div className="bg-white rounded-xl border border-[#e5e5e3] p-6 mb-6">
        <h2 className="text-sm font-semibold text-[#111] mb-4">Create new key</h2>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-xs text-[#6b7280] mb-1">Name</label>
            <input
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="e.g. Production key"
              className="w-full px-3 py-2 rounded-lg border border-[#e5e5e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#F6821F]/20 focus:border-[#F6821F]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#6b7280] mb-1">Environment</label>
            <div className="flex rounded-lg border border-[#e5e5e3] overflow-hidden">
              {(["LIVE", "TEST"] as const).map((env) => (
                <button
                  key={env}
                  onClick={() => setNewKeyEnv(env)}
                  className={`px-4 py-2 text-xs font-medium transition-colors ${
                    newKeyEnv === env
                      ? "bg-[#111] text-white"
                      : "bg-white text-[#6b7280] hover:bg-gray-50"
                  }`}
                >
                  {env}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={createKey}
            disabled={creating || !newKeyName.trim()}
            className="px-5 py-2 rounded-lg bg-[#111] text-white text-sm font-medium hover:bg-[#333] transition-colors disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create"}
          </button>
        </div>
      </div>

      {/* Keys table */}
      <div className="bg-white rounded-xl border border-[#e5e5e3] p-6">
        <h2 className="text-sm font-semibold text-[#111] mb-4">Your keys</h2>
        {keys.length === 0 ? (
          <p className="text-sm text-[#6b7280]">No API keys yet. Create one above to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#6b7280] border-b border-[#e5e5e3]">
                  <th className="pb-2 font-medium">Name</th>
                  <th className="pb-2 font-medium">Env</th>
                  <th className="pb-2 font-medium">Preview</th>
                  <th className="pb-2 font-medium">Created</th>
                  <th className="pb-2 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e3]">
                {keys.map((k) => (
                  <tr key={k.id}>
                    <td className="py-2 text-[#374151]">{k.name}</td>
                    <td className="py-2">
                      <Badge variant={k.environment}>{k.environment}</Badge>
                    </td>
                    <td className="py-2 font-mono text-xs text-[#6b7280]">{k.key_preview}</td>
                    <td className="py-2 text-[#6b7280]">
                      {new Date(k.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-2">
                      <button
                        onClick={() => revokeKey(k.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
