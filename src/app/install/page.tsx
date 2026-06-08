"use client";

import { useState, useEffect } from "react";
import {
  CheckCircle,
  XCircle,
  Database,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Loader2,
  Palette,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";

interface EnvChecks {
  NEXT_PUBLIC_SUPABASE_URL: boolean;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: boolean;
  SUPABASE_SERVICE_ROLE_KEY: boolean;
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: boolean;
  CLERK_SECRET_KEY: boolean;
}

export default function InstallPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [envChecks, setEnvChecks] = useState<EnvChecks | null>(null);
  const [allEnvPassed, setAllEnvPassed] = useState(false);
  const [connectionString, setConnectionString] = useState("");
  const [isMigrating, setIsMigrating] = useState(false);
  const [branding, setBranding] = useState({
    siteName: "My SaaS",
    primaryColor: "#cb0000",
    description: "Launch your SaaS in minutes.",
    currency: "USD",
  });
  const [isSavingBranding, setIsSavingBranding] = useState(false);

  useEffect(() => {
    checkInstallStatus();
  }, []);

  const checkInstallStatus = async () => {
    try {
      const res = await fetch("/api/system/status");
      const data = await res.json();
      if (data.isInstalled) {
        toast.info("System is already installed. Redirecting...");
        router.push("/");
        return;
      }
      checkEnv();
    } catch (error) {
      console.error("Status check failed", error);
    }
  };

  const checkEnv = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/system/check-env");
      const data = await res.json();
      setEnvChecks(data.checks);
      setAllEnvPassed(data.allPassed);
    } catch (error) {
      toast.error("Failed to check environment variables");
    } finally {
      setLoading(false);
    }
  };

  const handleMigration = async () => {
    if (!connectionString) {
      toast.error("Please enter the database connection string");
      return;
    }

    setIsMigrating(true);
    try {
      const res = await fetch("/api/system/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectionString }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        toast.success("Database installed successfully!");
        setStep(3);
      } else {
        toast.error(data.error || "Migration failed");
      }
    } catch (error) {
      toast.error("Migration request failed");
    } finally {
      setIsMigrating(false);
    }
  };

  const handleSaveBranding = async () => {
    setIsSavingBranding(true);
    try {
      const res = await fetch("/api/system/setup-branding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(branding),
      });

      if (res.ok) {
        toast.success("Branding applied!");
        setStep(4);
      } else {
        toast.error("Failed to save branding");
      }
    } catch (error) {
      toast.error("Request failed");
    } finally {
      setIsSavingBranding(false);
    }
  };

  const EnvItem = ({ label, passed }: { label: string; passed: boolean }) => (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
      <span className="font-mono text-sm text-gray-600">{label}</span>
      {passed ? (
        <CheckCircle className="w-5 h-5 text-green-500" />
      ) : (
        <XCircle className="w-5 h-5 text-red-500" />
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="font-heading text-4xl font-bold text-gray-900 mb-2">
            FreeCom AI Installer
          </h1>
          <p className="text-gray-500">Set up your platform in minutes.</p>
        </div>

        {/* Steps */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          {/* Progress Bar */}
          <div className="bg-gray-50 border-b border-gray-100 p-4 flex items-center justify-between text-sm font-medium text-gray-500">
            <span className={step >= 1 ? "text-us-primary" : ""}>
              1. Environment
            </span>
            <span className={step >= 2 ? "text-us-primary" : ""}>
              2. Database
            </span>
            <span className={step >= 3 ? "text-us-primary" : ""}>
              3. Branding
            </span>
            <span className={step >= 4 ? "text-us-primary" : ""}>
              4. Complete
            </span>
          </div>

          <div className="p-8">
            {step === 1 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-us-primary" />
                  Environment Check
                </h2>
                <p className="text-gray-600 mb-6">
                  We need to verify that your environment variables are set up
                  correctly in your deployment platform (Vercel/Railway) or
                  local `.env` file.
                </p>

                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                  </div>
                ) : (
                  <div className="space-y-3 mb-8">
                    {envChecks &&
                      Object.entries(envChecks).map(([key, passed]) => (
                        <EnvItem key={key} label={key} passed={passed} />
                      ))}
                  </div>
                )}

                {!allEnvPassed && !loading && (
                  <div className="bg-yellow-50 text-yellow-800 p-4 rounded-lg mb-6 text-sm flex gap-3 items-start">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <div>
                      Some environment variables are missing. Please add them to
                      your `.env` file or deployment settings and refresh this
                      page.
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={checkEnv}>
                    Refresh
                  </Button>
                  <Button
                    onClick={() => setStep(2)}
                    disabled={!allEnvPassed}
                    className="bg-us-primary hover:bg-us-secondary text-white"
                  >
                    Next Step <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Database className="w-6 h-6 text-us-primary" />
                  Database Setup
                </h2>
                <p className="text-gray-600 mb-6">
                  We will now install the schema and initial data into your
                  Supabase database. You need your{" "}
                  <strong>Transaction Connection Pooler String</strong> (port
                  6543) from Supabase Settings {">"} Database.
                </p>

                <div className="space-y-4 mb-8">
                  <div className="space-y-2">
                    <Label htmlFor="conn-string">
                      Connection String (PostgreSQL)
                    </Label>
                    <Input
                      id="conn-string"
                      type="password"
                      placeholder="postgres://postgres.xxxx:password@aws-0-region.pooler.supabase.com:6543/postgres"
                      value={connectionString}
                      onChange={(e) => setConnectionString(e.target.value)}
                    />
                    <p className="text-xs text-gray-400">
                      We use this only once to run the migration. It is not
                      saved.
                    </p>
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button
                    onClick={handleMigration}
                    disabled={isMigrating || !connectionString}
                    className="bg-us-primary hover:bg-us-secondary text-white min-w-[140px]"
                  >
                    {isMigrating ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Database className="w-4 h-4 mr-2" />
                    )}
                    Run Installer
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Palette className="w-6 h-6 text-us-primary" />
                  Branding Setup
                </h2>
                <p className="text-gray-600 mb-6">
                  Customize the look and feel of your platform.
                </p>

                <div className="space-y-4 mb-8">
                  <div className="space-y-2">
                    <Label htmlFor="site-name">Site Name</Label>
                    <Input
                      id="site-name"
                      value={branding.siteName}
                      onChange={(e) =>
                        setBranding({ ...branding, siteName: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="primary-color">Primary Color</Label>
                    <div className="flex gap-3">
                      <Input
                        id="primary-color"
                        type="color"
                        className="w-16 h-10 p-1"
                        value={branding.primaryColor}
                        onChange={(e) =>
                          setBranding({
                            ...branding,
                            primaryColor: e.target.value,
                          })
                        }
                      />
                      <Input
                        value={branding.primaryColor}
                        onChange={(e) =>
                          setBranding({
                            ...branding,
                            primaryColor: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Tagline / Description</Label>
                    <Input
                      id="description"
                      value={branding.description}
                      onChange={(e) =>
                        setBranding({
                          ...branding,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="currency">Store Currency</Label>
                    <Select
                      value={branding.currency}
                      onValueChange={(val) =>
                        setBranding({ ...branding, currency: val })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                        <SelectItem value="INR">INR (₹)</SelectItem>
                        <SelectItem value="CAD">CAD ($)</SelectItem>
                        <SelectItem value="AUD">AUD ($)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    onClick={handleSaveBranding}
                    disabled={isSavingBranding}
                    className="bg-us-primary hover:bg-us-secondary text-white"
                  >
                    {isSavingBranding ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : null}
                    Save & Continue
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-8"
              >
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Installation Complete!
                </h2>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  Your FreeCom AI platform is now ready. The database has been
                  seeded with default settings, products, and pages.
                </p>

                <Button
                  onClick={() => (window.location.href = "/")}
                  size="lg"
                  className="bg-us-primary hover:bg-us-secondary text-white"
                >
                  Go to Homepage
                </Button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
