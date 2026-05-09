"use client"

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type Flavor = { id: number; description: string; slug: string };

type Step = {
  id: number;
  humor_flavor_id: number;
  order_by: number;
  llm_system_prompt: string;
  llm_user_prompt: string;
};

type Image = { id: string; url: string };

type DarkModeOption = "system" | "light" | "dark";

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [flavors, setFlavors] = useState<Flavor[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [images, setImages] = useState<Image[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [newFlavor, setNewFlavor] = useState("");
  const [newStep, setNewStep] = useState("");
  const [newSystemPrompt, setNewSystemPrompt] = useState("");
  const [selectedFlavorId, setSelectedFlavorId] = useState<number | null>(null);
  const [darkModeOption, setDarkModeOption] = useState<DarkModeOption>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [captions, setCaptions] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [addingStep, setAddingStep] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loadingImages, setLoadingImages] = useState(false);

  const isDark =
    darkModeOption === "dark" ||
    (darkModeOption === "system" && systemDark);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => setSession(session));

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);

    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);

    mq.addEventListener("change", handler);

    return () => mq.removeEventListener("change", handler);
  }, []);

  const checkAdmin = async (email: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("is_superadmin, is_matrix_admin")
      .eq("email", email)
      .single();

    if (error) {
      console.log(error);
      return;
    }

    if (data.is_superadmin || data.is_matrix_admin) {
      setIsAdmin(true);
      getFlavors();
      getImages();
    }
  };

  useEffect(() => {
    if (session?.user?.email) checkAdmin(session.user.email);
  }, [session]);

  const getFlavors = async () => {
    const { data, error } = await supabase.from("humor_flavors").select("*");

    if (error) {
      console.log("GET FLAVORS ERROR:", error);
      setErrorMsg("Get flavors failed: " + error.message);
    } else {
      setFlavors(data || []);
    }
  };

  const getImages = async () => {
    setLoadingImages(true);

    const { data, error } = await supabase
      .from("images")
      .select("id, url")
      .limit(50);

    if (error) {
      console.log("GET IMAGES ERROR:", error);
      setErrorMsg("Get images failed: " + error.message);
    } else {
      setImages(data || []);

      if (data && data.length > 0 && !selectedImageId) {
        setSelectedImageId(data[0].id);
      }
    }

    setLoadingImages(false);
  };

  const toSlug = (text: string) =>
    text.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

  const createFlavor = async () => {
    setErrorMsg(null);

    if (!newFlavor.trim()) return;

    const slug = toSlug(newFlavor);

    const { error } = await supabase
      .from("humor_flavors")
      .insert([{ description: newFlavor.trim(), slug }]);

    if (error) {
      setErrorMsg("Add flavor failed: " + error.message);
    } else {
      setNewFlavor("");
      getFlavors();
      showSuccess("Flavor created!");
    }
  };

  const updateFlavor = async (id: number, description: string) => {
    const slug = toSlug(description);

    const { error } = await supabase
      .from("humor_flavors")
      .update({ description, slug })
      .eq("id", id);

    if (error) setErrorMsg("Update flavor failed: " + error.message);
  };

  const deleteFlavor = async (id: number) => {
    const { error } = await supabase.from("humor_flavors").delete().eq("id", id);

    if (error) {
      setErrorMsg("Delete flavor failed: " + error.message);
      return;
    }

    getFlavors();

    if (selectedFlavorId === id) {
      setSelectedFlavorId(null);
      setSteps([]);
    }

    showSuccess("Flavor deleted.");
  };

  const duplicateFlavor = async (flavor: Flavor) => {
    setErrorMsg(null);

    try {
      const copyName = `${flavor.description} Copy ${Date.now()}`;
      const copySlug = toSlug(copyName);

      const { data: newFlavorData, error: flavorError } = await supabase
        .from("humor_flavors")
        .insert([
          {
            description: copyName,
            slug: copySlug,
          },
        ])
        .select()
        .single();

      if (flavorError) {
        setErrorMsg("Duplicate flavor failed: " + flavorError.message);
        return;
      }

      const { data: originalSteps, error: stepsError } = await supabase
        .from("humor_flavor_steps")
        .select("*")
        .eq("humor_flavor_id", flavor.id)
        .order("order_by");

      if (stepsError) {
        setErrorMsg("Get original steps failed: " + stepsError.message);
        return;
      }

      if (originalSteps && originalSteps.length > 0) {
        const duplicatedSteps = originalSteps.map((step) => ({
          humor_flavor_id: newFlavorData.id,
          order_by: step.order_by,
          llm_system_prompt: step.llm_system_prompt,
          llm_user_prompt: step.llm_user_prompt,
          llm_temperature: step.llm_temperature,
          llm_input_type_id: step.llm_input_type_id,
          llm_output_type_id: step.llm_output_type_id,
          llm_model_id: step.llm_model_id,
          humor_flavor_step_type_id: step.humor_flavor_step_type_id,
          description: step.description || "",
          created_by_user_id: session?.user?.id,
          modified_by_user_id: session?.user?.id,
        }));

        const { error: duplicateStepsError } = await supabase
          .from("humor_flavor_steps")
          .insert(duplicatedSteps);

        if (duplicateStepsError) {
          setErrorMsg("Duplicate steps failed: " + duplicateStepsError.message);
          return;
        }
      }

      await getFlavors();
      await getSteps(newFlavorData.id);
      showSuccess("Flavor duplicated!");
    } catch (err) {
      setErrorMsg("Unexpected error: " + String(err));
    }
  };

  const getSteps = async (flavorId: number) => {
    setSelectedFlavorId(flavorId);

    const { data, error } = await supabase
      .from("humor_flavor_steps")
      .select("*")
      .eq("humor_flavor_id", flavorId)
      .order("order_by");

    if (error) {
      setErrorMsg("Get steps failed: " + error.message);
    } else {
      setSteps(data || []);
    }
  };

  const createStep = async () => {
    setErrorMsg(null);

    if (!selectedFlavorId) {
      setErrorMsg("Please select a humor flavor first.");
      return;
    }

    if (!newStep.trim()) {
      setErrorMsg("Step user prompt cannot be empty.");
      return;
    }

    setAddingStep(true);

    try {
      const userId = session?.user?.id;

      const { error } = await supabase.from("humor_flavor_steps").insert([
        {
          humor_flavor_id: selectedFlavorId,
          order_by: steps.length + 1,
          llm_system_prompt: newSystemPrompt.trim() || "You are a helpful assistant.",
          llm_user_prompt: newStep.trim(),
          llm_temperature: 0.7,
          llm_input_type_id: 1,
          llm_output_type_id: 2,
          llm_model_id: 1,
          humor_flavor_step_type_id: 1,
          description: "",
          created_by_user_id: userId,
          modified_by_user_id: userId,
        },
      ]);

      if (error) {
        setErrorMsg("Add step failed: " + error.message);
        return;
      }

      setNewStep("");
      setNewSystemPrompt("");
      await getSteps(selectedFlavorId);
      showSuccess("Step added!");
    } catch (err) {
      setErrorMsg("Unexpected error: " + String(err));
    } finally {
      setAddingStep(false);
    }
  };

  const updateStep = async (stepId: number, newText: string) => {
    const { error } = await supabase
      .from("humor_flavor_steps")
      .update({ llm_user_prompt: newText })
      .eq("id", stepId);

    if (error) setErrorMsg("Update step failed: " + error.message);
  };

  const updateSystemPrompt = async (stepId: number, newText: string) => {
    const { error } = await supabase
      .from("humor_flavor_steps")
      .update({ llm_system_prompt: newText })
      .eq("id", stepId);

    if (error) setErrorMsg("Update system prompt failed: " + error.message);
  };

  const deleteStep = async (id: number) => {
    const { error } = await supabase
      .from("humor_flavor_steps")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMsg("Delete step failed: " + error.message);
      return;
    }

    if (selectedFlavorId) {
      const remaining = steps.filter((s) => s.id !== id);
      const reordered = remaining.map((s, i) => ({ ...s, order_by: i + 1 }));

      setSteps(reordered);

      await Promise.all(
        reordered.map((s) =>
          supabase
            .from("humor_flavor_steps")
            .update({ order_by: s.order_by })
            .eq("id", s.id)
        )
      );

      await getSteps(selectedFlavorId);
    }

    showSuccess("Step deleted.");
  };

  const moveStep = async (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === steps.length - 1) return;

    const newSteps = [...steps];
    const swapIndex = direction === "up" ? index - 1 : index + 1;

    [newSteps[index], newSteps[swapIndex]] = [
      newSteps[swapIndex],
      newSteps[index],
    ];

    const updatedSteps = newSteps.map((step, i) => ({
      ...step,
      order_by: i + 1,
    }));

    setSteps(updatedSteps);

    await Promise.all(
      updatedSteps.map((step) =>
        supabase
          .from("humor_flavor_steps")
          .update({ order_by: step.order_by })
          .eq("id", step.id)
      )
    );

    if (selectedFlavorId) await getSteps(selectedFlavorId);
  };

  const generateCaptions = async () => {
    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;

    if (!accessToken) {
      setErrorMsg("You must be logged in.");
      return;
    }

    if (!selectedFlavorId) {
      setErrorMsg("Select a humor flavor first.");
      return;
    }

    if (!selectedImageId) {
      setErrorMsg("Select an image first.");
      return;
    }

    if (steps.length === 0) {
      setErrorMsg("This flavor has no steps yet.");
      return;
    }

    setGenerating(true);
    setCaptions([]);
    setErrorMsg(null);

    try {
      const res = await fetch(
        "https://api.almostcrackd.ai/pipeline/generate-captions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            imageId: selectedImageId,
            flavorId: selectedFlavorId,
          }),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        setErrorMsg(`API error ${res.status}: ${errText}`);
        return;
      }

      const text = await res.text();

      let parsed;

      try {
        parsed = JSON.parse(text);
      } catch {
        setErrorMsg("Could not parse API response: " + text);
        return;
      }

      const captionList: string[] = Array.isArray(parsed)
        ? parsed.map((c: any) => c.content).filter(Boolean)
        : parsed.captions || [];

      setCaptions(captionList);

      if (!captionList.length) {
        setErrorMsg("API returned no captions.");
      } else {
        showSuccess("Captions generated!");
      }
    } catch (err) {
      setErrorMsg("Generate failed: " + String(err));
    } finally {
      setGenerating(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  if (!session) {
    return (
      <main
        className="min-h-screen flex items-center justify-center px-6"
        style={{
          background:
            "linear-gradient(135deg, #e8e5ef 0%, #ddd7ea 40%, #cec5e1 75%, #c2b8d7 100%)",
        }}
      >
        <div
          className="w-full flex flex-col items-center text-center"
          style={{
            maxWidth: "760px",
            padding: "90px 70px",
            borderRadius: "34px",
            background: "rgba(247, 243, 255, 0.72)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            border: "1px solid rgba(255,255,255,0.35)",
            boxShadow: "0 10px 40px rgba(82, 60, 130, 0.08)",
          }}
        >
          <div
            style={{
              color: "#8169b8",
              fontSize: "22px",
              marginBottom: "26px",
            }}
          >
            ✦
          </div>

          <h1
            style={{
              fontSize: "clamp(3.6rem, 9vw, 6rem)",
              fontWeight: 900,
              letterSpacing: "-0.06em",
              marginBottom: "22px",
              lineHeight: 1,
            }}
          >
            <span style={{ color: "#19152b" }}>HUMOR</span>
            <span style={{ color: "#8d79c4" }}>FLAVORS</span>
          </h1>

          <p
            style={{
              color: "#807591",
              fontSize: "1.2rem",
              marginBottom: "52px",
            }}
          >
            Craft humor flavors. Chain the steps. Generate captions.
          </p>

          <button
            onClick={() =>
              supabase.auth.signInWithOAuth({
                provider: "google",
              })
            }
            style={{
              background: "rgba(255,255,255,0.95)",
              color: "#242424",
              borderRadius: "999px",
              height: "64px",
              width: "100%",
              maxWidth: "360px",
              fontSize: "1rem",
              fontWeight: 700,
              border: "1px solid rgba(140,120,190,0.18)",
              boxShadow: "0 4px 12px rgba(70,50,120,0.08)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "14px",
            }}
          >
            <GoogleIcon />
            Continue with Google
          </button>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <div style={{ padding: "40px", fontSize: "16px", color: "#6B6B67" }}>
        Not authorized
      </div>
    );
  }

  const selectedFlavor = flavors.find((f) => f.id === selectedFlavorId);
  const selectedImage = images.find((img) => img.id === selectedImageId);

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg-page: #F5F4F0;
          --bg-surface: #FFFFFF;
          --bg-muted: #F0EEE9;
          --border: rgba(0,0,0,0.08);
          --border-md: rgba(0,0,0,0.14);
          --text-1: #1A1A18;
          --text-2: #6B6B67;
          --text-3: #9E9E99;
          --purple-bg: #EEEDFE;
          --purple-mid: #7F77DD;
          --purple-deep: #3C3489;
          --purple-badge: #CECBF6;
          --purple-badge-text: #3C3489;
          --danger-bg: #FCEBEB;
          --danger-text: #A32D2D;
          --danger-border: #F09595;
          --success-bg: #E1F5EE;
          --success-text: #0F6E56;
          --success-border: #5DCAA5;
        }

        .dark {
          --bg-page: #141413;
          --bg-surface: #1E1E1C;
          --bg-muted: #252523;
          --border: rgba(255,255,255,0.07);
          --border-md: rgba(255,255,255,0.14);
          --text-1: #F0EFE9;
          --text-2: #A0A09A;
          --text-3: #6B6B67;
          --purple-bg: #26215C;
          --purple-mid: #7F77DD;
          --purple-deep: #AFA9EC;
          --purple-badge: #3C3489;
          --purple-badge-text: #CECBF6;
        }

        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

        .hf-topbar {
          background: var(--bg-surface);
          border-bottom: 0.5px solid var(--border);
          padding: 16px 28px 14px;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .hf-dots { display: flex; gap: 5px; margin-bottom: 7px; }
        .hf-dot { width: 8px; height: 8px; border-radius: 50%; }
        .hf-title { font-size: 26px; font-weight: 600; letter-spacing: -0.6px; color: var(--text-1); line-height: 1; }

        .hf-topbar-right { display: flex; align-items: center; gap: 14px; margin-bottom: 2px; }

        .hf-theme {
          display: flex; gap: 2px;
          background: var(--bg-muted);
          border: 0.5px solid var(--border);
          border-radius: 9px; padding: 3px;
        }

        .hf-theme-btn {
          font-size: 11px; padding: 4px 11px;
          border-radius: 7px; border: none; cursor: pointer;
          background: transparent; color: var(--text-2);
          font-family: inherit; transition: all 0.12s;
        }

        .hf-theme-btn.active {
          background: var(--bg-surface); color: var(--text-1);
          font-weight: 500; border: 0.5px solid var(--border-md);
        }

        .hf-signout-top {
          background: none; border: none; cursor: pointer;
          font-size: 12px; color: var(--text-3); font-family: inherit;
          transition: color 0.12s; padding: 0;
        }

        .hf-signout-top:hover { color: var(--danger-text); }

        .hf-content {
          max-width: 700px; margin: 0 auto;
          padding: 28px 24px;
          display: flex; flex-direction: column; gap: 18px;
        }

        .hf-banner {
          padding: 10px 14px; border-radius: 10px;
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          font-size: 13px;
        }

        .hf-banner.error { background: var(--danger-bg); border: 0.5px solid var(--danger-border); color: var(--danger-text); }
        .hf-banner.success { background: var(--success-bg); border: 0.5px solid var(--success-border); color: var(--success-text); }
        .hf-banner-close { background: none; border: none; cursor: pointer; font-size: 18px; color: inherit; opacity: 0.6; line-height: 1; }

        .hf-add-row { display: flex; gap: 8px; }

        .hf-input {
          flex: 1; height: 42px;
          border: 0.5px solid var(--border-md);
          border-radius: 11px; padding: 0 15px;
          font-size: 14px; background: var(--bg-surface);
          color: var(--text-1); outline: none; font-family: inherit;
          transition: border-color 0.12s;
        }

        .hf-input:focus { border-color: var(--purple-mid); }
        .hf-input:disabled { opacity: 0.4; cursor: not-allowed; }

        .hf-add-btn {
          height: 42px; padding: 0 20px; border-radius: 11px;
          border: none; background: var(--purple-deep);
          color: #EEEDFE; font-size: 13px; font-weight: 500;
          cursor: pointer; white-space: nowrap; font-family: inherit;
          transition: opacity 0.12s;
        }

        .hf-add-btn:hover { opacity: 0.85; }
        .hf-add-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        .hf-section-label {
          font-size: 10.5px; font-weight: 600; color: var(--text-3);
          letter-spacing: 0.09em; text-transform: uppercase;
        }

        .hf-list { display: flex; flex-direction: column; gap: 5px; }

        .hf-card {
          background: var(--bg-surface);
          border: 0.5px solid var(--border);
          border-radius: 11px; padding: 11px 15px;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          transition: border-color 0.12s;
        }

        .hf-card:hover { border-color: var(--border-md); }
        .hf-card.selected { border: 1.5px solid var(--purple-mid); background: var(--purple-bg); }

        .hf-card-left { display: flex; align-items: center; gap: 9px; flex: 1; min-width: 0; }
        .hf-card-icon { font-size: 13px; color: var(--text-3); flex-shrink: 0; line-height: 1; }
        .hf-card.selected .hf-card-icon { color: var(--purple-mid); }

        .hf-card-input {
          flex: 1; min-width: 0;
          background: transparent; border: none; outline: none;
          font-size: 14px; font-weight: 500; color: var(--text-1);
          font-family: inherit;
        }

        .hf-card.selected .hf-card-input { color: var(--purple-deep); }

        .hf-step-badge {
          font-size: 11px; font-weight: 500;
          background: var(--purple-badge); color: var(--purple-badge-text);
          border-radius: 20px; padding: 2px 9px; flex-shrink: 0;
        }

        .hf-card-actions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }

        .hf-steps-btn {
          height: 29px; padding: 0 13px; border-radius: 8px;
          border: 0.5px solid var(--border-md);
          background: transparent; color: var(--text-2);
          font-size: 12px; font-weight: 500; cursor: pointer;
          display: flex; align-items: center; gap: 4px;
          font-family: inherit; transition: all 0.12s;
        }

        .hf-steps-btn.active { background: var(--purple-deep); border-color: var(--purple-deep); color: #EEEDFE; }

        .hf-duplicate-btn {
          height: 29px; padding: 0 13px; border-radius: 8px;
          border: 0.5px solid var(--border-md);
          background: var(--bg-muted); color: var(--text-2);
          font-size: 12px; font-weight: 500; cursor: pointer;
          font-family: inherit; transition: all 0.12s;
        }

        .hf-duplicate-btn:hover {
          border-color: var(--purple-mid);
          color: var(--purple-deep);
        }

        .hf-del-btn {
          width: 29px; height: 29px; border-radius: 8px;
          border: 0.5px solid var(--border);
          background: transparent; color: var(--text-3);
          cursor: pointer; display: flex; align-items: center;
          justify-content: center; font-size: 13px; transition: all 0.12s;
        }

        .hf-del-btn:hover { border-color: var(--danger-border); color: var(--danger-text); background: var(--danger-bg); }

        .hf-empty { text-align: center; padding: 24px; font-size: 13px; color: var(--text-3); }

        .hf-img-panel {
          background: var(--bg-surface);
          border: 0.5px solid var(--border);
          border-radius: 12px; overflow: hidden;
        }

        .hf-img-panel-header {
          padding: 12px 16px;
          border-bottom: 0.5px solid var(--border);
          display: flex; align-items: center; justify-content: space-between;
        }

        .hf-img-panel-title { font-size: 13px; font-weight: 600; color: var(--text-1); }
        .hf-img-panel-sub { font-size: 11px; color: var(--text-3); margin-top: 1px; }
        .hf-img-panel-sub span { color: var(--purple-mid); font-weight: 500; }

        .hf-img-reload-btn {
          width: 28px; height: 28px; border-radius: 7px;
          border: 0.5px solid var(--border-md);
          background: transparent; color: var(--text-3);
          cursor: pointer; display: flex; align-items: center;
          justify-content: center; font-size: 13px; transition: all 0.12s;
        }

        .hf-img-reload-btn:hover { color: var(--purple-mid); border-color: var(--purple-mid); }

        .hf-img-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
          gap: 8px;
          padding: 14px;
          max-height: 300px;
          overflow-y: auto;
        }

        .hf-img-grid::-webkit-scrollbar { width: 4px; }
        .hf-img-grid::-webkit-scrollbar-track { background: transparent; }
        .hf-img-grid::-webkit-scrollbar-thumb { background: var(--border-md); border-radius: 4px; }

        .hf-img-item {
          position: relative; cursor: pointer;
          border-radius: 8px; overflow: hidden;
          border: 2px solid transparent;
          aspect-ratio: 1 / 1;
          transition: border-color 0.12s, transform 0.12s;
          background: var(--bg-muted);
        }

        .hf-img-item:hover { transform: scale(1.03); border-color: var(--border-md); }
        .hf-img-item.selected { border-color: var(--purple-mid); }

        .hf-img-item.selected::after {
          content: "✓";
          position: absolute; top: 4px; right: 4px;
          width: 18px; height: 18px; border-radius: 50%;
          background: var(--purple-mid); color: #fff;
          font-size: 10px; font-weight: 700;
          display: flex; align-items: center; justify-content: center;
        }

        .hf-img-thumb {
          width: 100%; height: 100%;
          object-fit: cover; display: block;
        }

        .hf-img-loading {
          padding: 24px; text-align: center;
          font-size: 13px; color: var(--text-3);
        }

        .hf-selected-preview {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 14px;
          border-top: 0.5px solid var(--border);
          background: var(--bg-muted);
        }

        .hf-preview-thumb {
          width: 40px; height: 40px; border-radius: 6px;
          object-fit: cover; border: 0.5px solid var(--border-md);
          flex-shrink: 0;
        }

        .hf-preview-info { flex: 1; min-width: 0; }
        .hf-preview-label { font-size: 10px; font-weight: 600; color: var(--text-3); text-transform: uppercase; letter-spacing: 0.07em; }
        .hf-preview-id { font-size: 11px; color: var(--text-2); font-family: monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }

        .hf-panel {
          background: var(--bg-surface);
          border: 0.5px solid var(--border);
          border-radius: 12px; overflow: hidden;
        }

        .hf-panel-header {
          padding: 13px 17px;
          border-bottom: 0.5px solid var(--border);
          display: flex; align-items: center; justify-content: space-between;
        }

        .hf-panel-title { font-size: 13px; font-weight: 600; color: var(--text-1); }
        .hf-panel-sub { font-size: 12px; color: var(--text-3); margin-top: 2px; }
        .hf-panel-sub span { color: var(--purple-mid); font-weight: 500; }

        .hf-gen-btn {
          height: 33px; padding: 0 15px; border-radius: 8px;
          border: none; background: var(--purple-mid); color: #fff;
          font-size: 12px; font-weight: 500; cursor: pointer;
          display: flex; align-items: center; gap: 5px;
          font-family: inherit; transition: opacity 0.12s; white-space: nowrap;
        }

        .hf-gen-btn:hover { opacity: 0.85; }
        .hf-gen-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .hf-panel-body { padding: 15px 17px; display: flex; flex-direction: column; gap: 11px; }

        .hf-step-add { display: flex; flex-direction: column; gap: 7px; }
        .hf-step-add-row { display: flex; gap: 7px; }

        .hf-sm-input {
          flex: 1; height: 34px;
          border: 0.5px solid var(--border-md); border-radius: 8px;
          padding: 0 11px; font-size: 13px;
          background: var(--bg-muted); color: var(--text-1);
          font-family: inherit; outline: none; transition: border-color 0.12s;
        }

        .hf-sm-input:focus { border-color: var(--purple-mid); }
        .hf-sm-input:disabled { opacity: 0.4; cursor: not-allowed; }

        .hf-sm-btn {
          height: 34px; padding: 0 13px; border-radius: 8px;
          border: 0.5px solid var(--border-md);
          background: transparent; color: var(--text-2);
          font-size: 12px; font-weight: 500; cursor: pointer;
          white-space: nowrap; font-family: inherit; transition: all 0.12s;
        }

        .hf-sm-btn:hover { background: var(--bg-muted); }
        .hf-sm-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        .hf-step-card { border: 0.5px solid var(--border); border-radius: 9px; overflow: hidden; }

        .hf-step-head {
          padding: 7px 11px; background: var(--bg-muted);
          display: flex; align-items: center; justify-content: space-between;
          border-bottom: 0.5px solid var(--border);
        }

        .hf-step-num { font-size: 11px; font-weight: 600; color: var(--text-2); letter-spacing: 0.03em; }
        .hf-step-actions { display: flex; gap: 3px; }

        .hf-sort-btn {
          width: 24px; height: 24px; border-radius: 6px;
          border: 0.5px solid var(--border); background: transparent;
          color: var(--text-3); font-size: 12px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.12s;
        }

        .hf-sort-btn:hover { border-color: var(--border-md); color: var(--text-2); }
        .hf-sort-btn:disabled { opacity: 0.25; cursor: not-allowed; }
        .hf-sort-btn.danger:hover { border-color: var(--danger-border); color: var(--danger-text); background: var(--danger-bg); }

        .hf-step-cols { display: grid; grid-template-columns: 1fr 1fr; }
        .hf-step-col { padding: 9px 11px; }
        .hf-step-col + .hf-step-col { border-left: 0.5px solid var(--border); }
        .hf-col-label { font-size: 9.5px; font-weight: 600; color: var(--text-3); letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 5px; }

        .hf-textarea {
          width: 100%; padding: 0; border: none; outline: none; resize: none;
          font-size: 12.5px; color: var(--text-2); line-height: 1.55;
          background: transparent; font-family: inherit;
        }

        .hf-captions { border: 0.5px solid var(--border); border-radius: 9px; overflow: hidden; }
        .hf-captions-label { font-size: 11px; font-weight: 600; color: var(--text-2); padding: 9px 13px; border-bottom: 0.5px solid var(--border); }
        .hf-caption-row { display: flex; align-items: flex-start; gap: 11px; padding: 9px 13px; border-bottom: 0.5px solid var(--border); }
        .hf-caption-row:last-child { border-bottom: none; }

        .hf-cap-num {
          width: 21px; height: 21px; border-radius: 50%;
          background: var(--bg-muted); border: 0.5px solid var(--border);
          font-size: 10.5px; font-weight: 600; color: var(--text-3);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; margin-top: 1px;
        }

        .hf-cap-text { font-size: 13px; color: var(--text-1); line-height: 1.5; }
      `}</style>

      <div
        className={isDark ? "dark" : ""}
        style={{ minHeight: "100vh", background: "var(--bg-page)" }}
      >
        <div className="hf-topbar">
          <div>
            <div className="hf-dots">
              <div className="hf-dot" style={{ background: "#F0997B" }} />
              <div className="hf-dot" style={{ background: "#5DCAA5" }} />
              <div className="hf-dot" style={{ background: "#85B7EB" }} />
            </div>
            <h1 className="hf-title">Humor Flavors</h1>
          </div>

          <div className="hf-topbar-right">
            <div className="hf-theme">
              {(["light", "system", "dark"] as DarkModeOption[]).map((opt) => (
                <button
                  key={opt}
                  className={`hf-theme-btn${
                    darkModeOption === opt ? " active" : ""
                  }`}
                  onClick={() => setDarkModeOption(opt)}
                >
                  {opt === "light"
                    ? "☀ Light"
                    : opt === "system"
                    ? "System"
                    : "☽ Dark"}
                </button>
              ))}
            </div>

            <button
              className="hf-signout-top"
              onClick={() => supabase.auth.signOut()}
            >
              Sign out
            </button>
          </div>
        </div>

        <div className="hf-content">
          {errorMsg && (
            <div className="hf-banner error">
              <span>{errorMsg}</span>
              <button
                className="hf-banner-close"
                onClick={() => setErrorMsg(null)}
              >
                ×
              </button>
            </div>
          )}

          {successMsg && (
            <div className="hf-banner success">
              <span>✓ {successMsg}</span>
            </div>
          )}

          <div className="hf-add-row">
            <input
              className="hf-input"
              placeholder="New flavor description…"
              value={newFlavor}
              onChange={(e) => setNewFlavor(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createFlavor()}
            />
            <button
              className="hf-add-btn"
              onClick={createFlavor}
              disabled={!newFlavor.trim()}
            >
              + Add flavor
            </button>
          </div>

          <p className="hf-section-label">Your flavors</p>

          <div className="hf-list">
            {flavors.length === 0 && (
              <p className="hf-empty">No flavors yet. Add one above!</p>
            )}

            {flavors.map((f) => (
              <div
                key={f.id}
                className={`hf-card${
                  selectedFlavorId === f.id ? " selected" : ""
                }`}
              >
                <div className="hf-card-left">
                  <span className="hf-card-icon">✦</span>

                  <input
                    className="hf-card-input"
                    value={f.description || ""}
                    onChange={(e) =>
                      setFlavors(
                        flavors.map((f1) =>
                          f1.id === f.id
                            ? { ...f1, description: e.target.value }
                            : f1
                        )
                      )
                    }
                    onBlur={(e) => updateFlavor(f.id, e.target.value)}
                  />

                  {selectedFlavorId === f.id && steps.length > 0 && (
                    <span className="hf-step-badge">
                      {steps.length} step{steps.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>

                <div className="hf-card-actions">
                  <button
                    className={`hf-steps-btn${
                      selectedFlavorId === f.id ? " active" : ""
                    }`}
                    onClick={() => getSteps(f.id)}
                  >
                    {selectedFlavorId === f.id ? "✓ Steps" : "Steps"}
                  </button>

                  <button
                    className="hf-duplicate-btn"
                    onClick={() => duplicateFlavor(f)}
                    title="Duplicate flavor"
                  >
                    Duplicate
                  </button>

                  <button
                    className="hf-del-btn"
                    onClick={() => deleteFlavor(f.id)}
                    title="Delete"
                  >
                    🗑
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="hf-section-label">Pick an image</p>

          <div className="hf-img-panel">
            <div className="hf-img-panel-header">
              <div>
                <p className="hf-img-panel-title">Images</p>
                <p className="hf-img-panel-sub">
                  {selectedImageId ? (
                    <>
                      <span>{images.length}</span> loaded · 1 selected
                    </>
                  ) : (
                    "Click an image to select it for caption generation"
                  )}
                </p>
              </div>

              <button
                className="hf-img-reload-btn"
                onClick={getImages}
                title="Reload images"
                disabled={loadingImages}
              >
                ↺
              </button>
            </div>

            {loadingImages ? (
              <p className="hf-img-loading">Loading images…</p>
            ) : images.length === 0 ? (
              <p className="hf-img-loading">No images found in the database.</p>
            ) : (
              <div className="hf-img-grid">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className={`hf-img-item${
                      selectedImageId === img.id ? " selected" : ""
                    }`}
                    onClick={() => setSelectedImageId(img.id)}
                    title={img.id}
                  >
                    <img
                      className="hf-img-thumb"
                      src={img.url}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.opacity = "0.2";
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            {selectedImage && (
              <div className="hf-selected-preview">
                <img
                  className="hf-preview-thumb"
                  src={selectedImage.url}
                  alt=""
                />
                <div className="hf-preview-info">
                  <p className="hf-preview-label">Selected image</p>
                  <p className="hf-preview-id">{selectedImage.id}</p>
                </div>
              </div>
            )}
          </div>

          <div className="hf-panel">
            <div className="hf-panel-header">
              <div>
                <p className="hf-panel-title">Steps</p>
                <p className="hf-panel-sub">
                  {selectedFlavor ? (
                    <>
                      <span>{selectedFlavor.description}</span>
                    </>
                  ) : (
                    "Select a flavor above to get started"
                  )}
                </p>
              </div>

              <button
                className="hf-gen-btn"
                onClick={generateCaptions}
                disabled={!selectedFlavorId || !selectedImageId || generating}
                title={!selectedImageId ? "Select an image first" : ""}
              >
                {generating ? "Generating…" : "▷ Generate captions"}
              </button>
            </div>

            <div className="hf-panel-body">
              <div className="hf-step-add">
                <input
                  className="hf-sm-input"
                  style={{ width: "100%" }}
                  placeholder="System prompt (optional)…"
                  value={newSystemPrompt}
                  onChange={(e) => setNewSystemPrompt(e.target.value)}
                  disabled={!selectedFlavorId}
                />

                <div className="hf-step-add-row">
                  <input
                    className="hf-sm-input"
                    placeholder={
                      selectedFlavorId
                        ? "User prompt…"
                        : "Select a flavor first…"
                    }
                    value={newStep}
                    onChange={(e) => setNewStep(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && createStep()}
                    disabled={!selectedFlavorId}
                  />

                  <button
                    className="hf-sm-btn"
                    onClick={createStep}
                    disabled={!selectedFlavorId || !newStep.trim() || addingStep}
                  >
                    {addingStep ? "Adding…" : "+ Add step"}
                  </button>
                </div>
              </div>

              {!selectedFlavorId && (
                <p className="hf-empty">No flavor selected.</p>
              )}

              {selectedFlavorId && steps.length === 0 && (
                <p className="hf-empty">No steps yet. Add one above!</p>
              )}

              {steps.map((s, index) => (
                <div key={s.id} className="hf-step-card">
                  <div className="hf-step-head">
                    <span className="hf-step-num">Step {s.order_by}</span>

                    <div className="hf-step-actions">
                      <button
                        className="hf-sort-btn"
                        onClick={() => moveStep(index, "up")}
                        disabled={index === 0}
                        title="Move up"
                      >
                        ↑
                      </button>

                      <button
                        className="hf-sort-btn"
                        onClick={() => moveStep(index, "down")}
                        disabled={index === steps.length - 1}
                        title="Move down"
                      >
                        ↓
                      </button>

                      <button
                        className="hf-sort-btn danger"
                        onClick={() => deleteStep(s.id)}
                        title="Delete"
                      >
                        🗑
                      </button>
                    </div>
                  </div>

                  <div className="hf-step-cols">
                    <div className="hf-step-col">
                      <p className="hf-col-label">System</p>
                      <textarea
                        className="hf-textarea"
                        rows={2}
                        value={s.llm_system_prompt || ""}
                        onChange={(e) => {
                          const u = [...steps];
                          u[index] = {
                            ...u[index],
                            llm_system_prompt: e.target.value,
                          };
                          setSteps(u);
                        }}
                        onBlur={(e) =>
                          updateSystemPrompt(s.id, e.target.value)
                        }
                      />
                    </div>

                    <div className="hf-step-col">
                      <p className="hf-col-label">User</p>
                      <textarea
                        className="hf-textarea"
                        rows={2}
                        value={s.llm_user_prompt || ""}
                        onChange={(e) => {
                          const u = [...steps];
                          u[index] = {
                            ...u[index],
                            llm_user_prompt: e.target.value,
                          };
                          setSteps(u);
                        }}
                        onBlur={(e) => updateStep(s.id, e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}

              {captions.length > 0 && (
                <div className="hf-captions">
                  <p className="hf-captions-label">Generated captions</p>

                  {captions.map((caption, i) => (
                    <div key={i} className="hf-caption-row">
                      <div className="hf-cap-num">{i + 1}</div>
                      <p className="hf-cap-text">{caption}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function GoogleIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 18 18"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908C16.658 14.233 17.64 11.925 17.64 9.2z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
        fill="#34A853"
      />
      <path
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
        fill="#EA4335"
      />
    </svg>
  );
}