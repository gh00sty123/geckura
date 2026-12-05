"use client";

import { useState, useEffect } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createProjectTx } from "@/lib/actions";
import { getSolanaErrorDetails } from "@/lib/program-ix";
import toast from "react-hot-toast";
import { ImageUpload } from "@/components/ImageUpload";

export default function NewProjectPage() {
  const wallet = useWallet();
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [logoUri, setLogoUri] = useState("");
  const [bgUri, setBgUri] = useState("");
  const [themeColor, setThemeColor] = useState("#1cac64");
  const [adminWallet, setAdminWallet] = useState("");
  const PRIMARY_FEE_WALLET = "FBPFAtDxCwPEKb5kUp779TdFQU3hyPmfjT2LwtrkKscq";
  const SECONDARY_FEE_WALLET = "9xQeQCtdv4URZ9wTnv2N31A3S6d85s1D4x9gZtLrtg52";

  const [feeWallet, setFeeWallet] = useState(PRIMARY_FEE_WALLET);
  const [feeWallet2, setFeeWallet2] = useState(SECONDARY_FEE_WALLET);
  const [feeLamports, setFeeLamports] = useState("0");
  const [solRankingPoints, setSolRankingPoints] = useState("2");
  const [tokenRankingPoints, setTokenRankingPoints] = useState("1");
  const [rentClaimMode, setRentClaimMode] = useState("0");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedPackage, setSelectedPackage] = useState("basic");

  // Read preselected package from query params safely on client mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const pkg = params.get("package");
      if (pkg === "basic" || pkg === "pro" || pkg === "enterprise") {
        setSelectedPackage(pkg);
      }
    }
  }, []);

  const isAdmin = wallet.publicKey?.toBase58() === "FBPFAtDxCwPEKb5kUp779TdFQU3hyPmfjT2LwtrkKscq";

  // Pre-fill Admin Wallet with connected wallet for creators (not platform admin)
  useEffect(() => {
    if (!isAdmin && wallet.publicKey && !adminWallet) {
      setAdminWallet(wallet.publicKey.toBase58());
    }
  }, [isAdmin, wallet.publicKey, adminWallet]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setSubmitting(true);
    setError(null);

    if (isAdmin) {
      // Direct on-chain creation by platform administrator
      try {
        const feeSol = parseFloat(feeLamports);
        if (isNaN(feeSol) || feeSol < 0) {
          throw new Error("Fee must be a non-negative number");
        }
        const feeLamportsValue = Math.round(feeSol * 1e9);

        const solPoints = parseInt(solRankingPoints);
        if (isNaN(solPoints) || solPoints < 0) {
          throw new Error("SOL ranking points must be a non-negative number");
        }

        const tokenPoints = parseInt(tokenRankingPoints);
        if (isNaN(tokenPoints) || tokenPoints < 0) {
          throw new Error("Token ranking points must be a non-negative number");
        }

        await createProjectTx(wallet, {
          slug,
          authority: new PublicKey(adminWallet),
          feeWallet: new PublicKey(feeWallet),
          feeWallet2: new PublicKey(feeWallet2),
          feeLamports: feeLamportsValue,
          solRankingPoints: solPoints,
          tokenRankingPoints: tokenPoints,
          rentClaimMode: parseInt(rentClaimMode),
        });

        if (typeof window !== "undefined") {
          localStorage.setItem(
            `project_branding_${slug}`,
            JSON.stringify({
              name: name || slug,
              description,
              logoUri,
              bgUri,
              themeColor,
            })
          );
        }

        toast.success("Project created successfully!");
        router.push("/admin");
      } catch (err: any) {
        const errorMsg = getSolanaErrorDetails(err);
        setError(errorMsg);
        if (errorMsg.includes("cancelled") || errorMsg.includes("rejected")) {
          toast.error("Transaction cancelled");
        } else {
          toast.error(errorMsg || "Failed to create project");
        }
      } finally {
        setSubmitting(false);
      }
    } else {
      // Creator project request submission via Discord
      try {
        const formattedMsg = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🦎 **GECKURA BOX - NEW PROJECT LAUNCH REQUEST** 🦎
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📦 **Package Tier:** \`${selectedPackage.toUpperCase()}\`
📛 **Project Name:** \`${name}\`
🔗 **Slug (URL Path):** \`/${slug}\`
🎨 **Theme Color:** \`${themeColor}\`

📝 **Description:** 
> *${description}*

👤 **Creator Admin Wallet:**
\`\`\`${adminWallet}\`\`\`

🖼️ **Logo URL:**
${logoUri || "Not Provided"}

🖼️ **Banner URL:**
${bgUri || "Not Provided"}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
*Generated automatically by Geckura Launch Portal. Please paste this request in the support channel.*
        `.trim();

        await navigator.clipboard.writeText(formattedMsg);
        toast.success("Project request copied to clipboard!");
        
        toast((t) => (
          <span className="text-xs text-[#1a3a2a]">
            Opening Discord Support. Paste your copied project request in the chat!
          </span>
        ), { duration: 4500, icon: "💬" });

        setTimeout(() => {
          window.open("https://discord.gg/YfxtrU8Sm", "_blank");
          setSubmitting(false);
        }, 1500);
      } catch (err) {
        setError("Could not automatically copy request to clipboard. Please select and copy manually.");
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto pb-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">{isAdmin ? "Admin: Deploy Project" : "Configure Project Request"}</h1>
          <p className="text-sm text-[#3d6b4e] mt-1">
            {isAdmin 
              ? "Instantly initialize a project on-chain." 
              : "Set up your project details to submit your launch request."
            }
          </p>
        </div>
        <Link href="/" className="text-sm text-[#2d5a3f] hover:text-[#0f2618] transition">
          ← Back
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-900/30 border border-red-700 text-red-300 text-sm mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Selected Package Tier */}
        <div className="bg-[#d9f5cc]/60 border border-[#1cac64]/20/80 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#1a3a2a] uppercase tracking-wider">Plan Selected</h3>
          <div>
            <label className="block text-xs text-[#3d6b4e] uppercase mb-1">Package Tier</label>
            <select
              value={selectedPackage}
              onChange={(e) => setSelectedPackage(e.target.value)}
              className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] cursor-pointer"
            >
              <option value="basic">Basic (1 SOL)</option>
              <option value="pro">Pro (2 SOL)</option>
              <option value="enterprise">Enterprise (4 SOL)</option>
            </select>
          </div>
        </div>

        {/* Basic Info */}
        <div className="bg-[#d9f5cc]/60 border border-[#1cac64]/20/80 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#1a3a2a] uppercase tracking-wider">Basic Information</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-[#3d6b4e] uppercase mb-1">Project Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] placeholder-[#6b9b7a]"
                placeholder="Awesome Mystery Boxes"
              />
            </div>

            <div>
              <label className="block text-xs text-[#3d6b4e] uppercase mb-1">Slug (URL friendly)</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] placeholder-[#6b9b7a] font-mono"
                placeholder="awesome-boxes"
              />
            </div>

            <div>
              <label className="block text-xs text-[#3d6b4e] uppercase mb-1">Description</label>
              <textarea
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] placeholder-[#6b9b7a] min-h-24"
                placeholder="Tell us about your project..."
              />
            </div>
          </div>
        </div>

        {/* Branding */}
        <div className="bg-[#d9f5cc]/60 border border-[#1cac64]/20/80 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#1a3a2a] uppercase tracking-wider">Branding</h3>

          <div className="space-y-4">
            <ImageUpload 
              label="Logo Image (IPFS/URL)" 
              value={logoUri} 
              onChange={setLogoUri} 
            />

            <ImageUpload 
              label="Background Banner Image (IPFS/URL)" 
              value={bgUri} 
              onChange={setBgUri} 
            />

            <div>
              <label className="block text-xs text-[#3d6b4e] uppercase mb-1">Theme Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="w-12 h-12 rounded border-0 cursor-pointer"
                />
                <input
                  type="text"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="flex-1 bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Admin Wallet configuration */}
        <div className="bg-[#d9f5cc]/60 border border-[#1cac64]/20/80 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#1a3a2a] uppercase tracking-wider">Creator Authority</h3>
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs text-[#3d6b4e] uppercase">Creator Admin Wallet (authority over drops)</label>
              {wallet.publicKey && (
                <button
                  type="button"
                  onClick={() => setAdminWallet(wallet.publicKey!.toBase58())}
                  className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
                >
                  Use Connected Wallet
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={adminWallet}
              onChange={(e) => setAdminWallet(e.target.value)}
              className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] placeholder-[#6b9b7a] font-mono"
              placeholder="Enter Solana wallet address"
            />
          </div>
        </div>

        {/* Fees & Platform Config (Only visible to the platform administrator) */}
        {isAdmin && (
          <div className="bg-[#d9f5cc]/60 border border-[#1cac64]/20/80 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider">Platform & Fees Configuration (Admin Only)</h3>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs text-[#3d6b4e] uppercase font-bold">Platform Fee Wallet 1 (Primary 50/50 Split Recipient)</label>
                  {wallet.publicKey && (
                    <button
                      type="button"
                      onClick={() => setFeeWallet(wallet.publicKey!.toBase58())}
                      className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
                    >
                      Use Connected Wallet
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={feeWallet}
                  onChange={(e) => setFeeWallet(e.target.value)}
                  className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] placeholder-[#6b9b7a] font-mono"
                  placeholder="Enter Primary Solana wallet address"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs text-[#3d6b4e] uppercase font-bold">Platform Fee Wallet 2 (Secondary 50/50 Split Recipient)</label>
                  {wallet.publicKey && (
                    <button
                      type="button"
                      onClick={() => setFeeWallet2(wallet.publicKey!.toBase58())}
                      className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
                    >
                      Use Connected Wallet
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={feeWallet2}
                  onChange={(e) => setFeeWallet2(e.target.value)}
                  className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] placeholder-[#6b9b7a] font-mono"
                  placeholder="Enter Secondary Solana wallet address"
                />
              </div>


              <div>
                <label className="block text-xs text-[#3d6b4e] uppercase mb-1">Platform Fee (SOL per box opened)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.000000001"
                  value={feeLamports}
                  onChange={(e) => setFeeLamports(e.target.value)}
                  className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618]"
                  placeholder="0.001"
                />
                <p className="text-xs text-[#3d6b4e] mt-1">1 SOL = 1,000,000,000 lamports</p>
              </div>

              <div>
                <label className="block text-xs text-[#3d6b4e] uppercase mb-1">ATA Rent Claim Recipient</label>
                <select
                  value={rentClaimMode}
                  onChange={(e) => setRentClaimMode(e.target.value)}
                  className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] cursor-pointer"
                >
                  <option value="0">Project Authority (Default)</option>
                  <option value="1">Platform Treasury</option>
                </select>
                <p className="text-xs text-[#3d6b4e] mt-1">
                  Determines who receives the reclaimed Solana rent (~0.002 SOL) when vault Associated Token Accounts are closed.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Leaderboard Config (Only visible to the platform administrator) */}
        {isAdmin && (
          <div className="bg-[#d9f5cc]/60 border border-[#1cac64]/20/80 rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider">Leaderboard Points (Admin Only)</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-[#3d6b4e] uppercase mb-1">Points per SOL Box Open</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={solRankingPoints}
                  onChange={(e) => setSolRankingPoints(e.target.value)}
                  className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] placeholder-[#6b9b7a]"
                  placeholder="2"
                />
              </div>
              <div>
                <label className="block text-xs text-[#3d6b4e] uppercase mb-1">Points per Token Box Open</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={tokenRankingPoints}
                  onChange={(e) => setTokenRankingPoints(e.target.value)}
                  className="w-full bg-[#d9f5cc] border border-gray-700 rounded-lg px-4 py-3 text-[#0f2618] placeholder-[#6b9b7a]"
                  placeholder="1"
                />
              </div>
            </div>
          </div>
        )}

        {/* Submit */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={submitting}
            className={`px-6 py-3 rounded-xl text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed text-[#0f2618] cursor-pointer ${
              isAdmin 
                ? "bg-purple-600 hover:bg-purple-700" 
                : "bg-gradient-to-r from-[#1cac64] to-emerald-500 !text-black font-extrabold shadow-[0_0_20px_rgba(28,172,100,0.2)] hover:shadow-[0_0_30px_rgba(28,172,100,0.4)]"
            }`}
          >
            {submitting ? (
              "Processing..."
            ) : isAdmin ? (
              "Deploy Project On-Chain"
            ) : (
              "Copy Request & Continue to Discord"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
