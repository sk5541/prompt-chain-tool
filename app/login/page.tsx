"use client";

export default function LoginPage() {
  return (
    <main
      className="min-h-screen flex items-center justify-center px-6"
      style={{
        background:
          "linear-gradient(135deg, #e8e5ef 0%, #ddd7ea 40%, #cec5e1 75%, #c2b8d7 100%)",
        fontFamily: "Inter, sans-serif",
      }}
    >
      {/* Card */}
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
        {/* Sparkle */}
        <div
          style={{
            color: "#8169b8",
            fontSize: "22px",
            marginBottom: "26px",
          }}
        >
          ✦
        </div>

        {/* Logo */}
        <h1
          className="leading-none"
          style={{
            fontSize: "clamp(3.6rem, 9vw, 6rem)",
            fontWeight: 900,
            letterSpacing: "-0.06em",
            marginBottom: "22px",
          }}
        >
          <span style={{ color: "#19152b" }}>HUMOR</span>
          <span style={{ color: "#8d79c4" }}>FLAVORS</span>
        </h1>

        {/* Subtitle */}
        <p
          style={{
            color: "#807591",
            fontSize: "1.2rem",
            fontWeight: 400,
            marginBottom: "52px",
            letterSpacing: "-0.01em",
          }}
        >
          Craft humor flavors. Chain the steps. Generate captions.
        </p>

        {/* Button */}
        <a
          href="/api/auth/google"
          className="no-underline flex items-center justify-center gap-4"
          style={{
            background: "rgba(255,255,255,0.92)",
            color: "#242424",
            borderRadius: "999px",
            height: "64px",
            width: "100%",
            maxWidth: "360px",
            fontSize: "1.15rem",
            fontWeight: 700,
            border: "1px solid rgba(140,120,190,0.18)",
            boxShadow: "0 4px 12px rgba(70,50,120,0.08)",
            transition: "all 0.18s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.boxShadow =
              "0 8px 20px rgba(90,70,150,0.16)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0px)";
            e.currentTarget.style.boxShadow =
              "0 4px 12px rgba(70,50,120,0.08)";
          }}
        >
          <GoogleIcon />
          Continue with Google
        </a>
      </div>
    </main>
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