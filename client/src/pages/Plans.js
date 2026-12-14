import React, { useState } from "react";

const plans = [
  {
    name: "Free",
    subtitle: "For individuals getting started",
    price: "₹0",
    period: "Forever",
    description: "Explore the essential BulkMail features.",
    features: [
      "Email campaign management",
      "Contact management",
      "CSV contact import",
      "Campaign analytics",
      "Email templates",
    ],
    button: "Current Plan",
    recommended: false,
  },
  {
    name: "Pro",
    subtitle: "For growing businesses",
    price: "₹499",
    period: "Per month",
    description: "More tools for growing your email marketing.",
    features: [
      "Everything in Free",
      "Advanced campaign analytics",
      "Email automation",
      "Scheduled campaigns",
      "Priority support",
    ],
    button: "Select Pro",
    recommended: true,
  },
  {
    name: "Business",
    subtitle: "For teams and businesses",
    price: "₹999",
    period: "Per month",
    description: "More flexibility for business operations.",
    features: [
      "Everything in Pro",
      "Advanced automation",
      "Multiple workspaces",
      "Advanced reporting",
      "Dedicated support",
    ],
    button: "Select Business",
    recommended: false,
  },
];

function Plans({ selectedPlan, onSelectPlan }) {
  const [message, setMessage] = useState("");

  const selectPlan = (planName) => {
    if (selectedPlan === planName) return;

    onSelectPlan(planName);

    setMessage(
      `${planName} plan selected successfully.`
    );
  };

  return (
    <div style={{ paddingBottom: "35px" }}>
      <style>
        {`
          .plans-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 20px;
            align-items: stretch;
          }

          .plan-card {
            position: relative;
            display: flex;
            flex-direction: column;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 16px;
            padding: 25px;
            transition: transform 0.2s, border-color 0.2s;
          }

          .plan-card:hover {
            transform: translateY(-4px);
            border-color: var(--accent);
          }

          .plan-card.recommended {
            border: 2px solid var(--accent);
          }

          .plan-feature {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            margin-bottom: 15px;
            font-size: 13px;
            color: var(--text);
            line-height: 1.5;
          }

          .plan-select-button {
            width: 100%;
            margin-top: auto;
            padding: 13px;
            border-radius: 9px;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            transition: 0.2s;
          }

          .plan-select-button.primary {
            border: none;
            background: var(--accent);
            color: white;
          }

          .plan-select-button.secondary {
            border: 1px solid var(--border);
            background: var(--surface-muted);
            color: var(--text);
          }

          .plan-select-button:disabled {
            opacity: 0.65;
            cursor: default;
          }

          @media(max-width: 950px) {
            .plans-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }

          @media(max-width: 620px) {
            .plans-grid {
              grid-template-columns: 1fr;
            }

            .plan-card {
              padding: 21px;
            }
          }
        `}
      </style>

      {/* HEADER */}
      <div style={{ marginBottom: "30px" }}>
        <p className="eyebrow">WORKSPACE / SUBSCRIPTION</p>

        <h1
          style={{
            color: "var(--heading)",
            fontSize: "27px",
            fontWeight: 750,
            margin: "0 0 9px",
          }}
        >
          Plans & Pricing
        </h1>

        <p
          style={{
            color: "var(--muted)",
            fontSize: "14px",
            lineHeight: 1.6,
          }}
        >
          Choose the plan that matches your business goals.
        </p>
      </div>

      {/* CURRENT PLAN */}
      <div
        style={{
          background: "var(--surface-muted)",
          border: "1px solid var(--border)",
          borderRadius: "12px",
          padding: "17px 20px",
          marginBottom: "28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <p
            style={{
              color: "var(--muted)",
              fontSize: "11px",
              fontWeight: 700,
              margin: "0 0 6px",
            }}
          >
            YOUR SELECTED PLAN
          </p>

          <h3
            style={{
              color: "var(--heading)",
              fontSize: "19px",
              margin: 0,
            }}
          >
            {selectedPlan}
          </h3>
        </div>

        <span
          style={{
            background: "rgba(22,163,74,0.12)",
            color: "#16a34a",
            padding: "7px 12px",
            borderRadius: "20px",
            fontSize: "11px",
            fontWeight: 700,
          }}
        >
          ● Selected
        </span>
      </div>

      {/* SUCCESS MESSAGE */}
      {message && (
        <div
          style={{
            padding: "13px 16px",
            borderRadius: "9px",
            background: "rgba(22,163,74,0.10)",
            border: "1px solid rgba(22,163,74,0.25)",
            color: "#16a34a",
            fontSize: "13px",
            marginBottom: "22px",
          }}
        >
          {message}
        </div>
      )}

      {/* PLAN CARDS */}
      <div className="plans-grid">
        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.name;

          return (
            <div
              key={plan.name}
              className={`plan-card ${
                plan.recommended ? "recommended" : ""
              }`}
            >
              {plan.recommended && (
                <div
                  style={{
                    position: "absolute",
                    top: "-13px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "var(--accent)",
                    color: "#fff",
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "10px",
                    fontWeight: 750,
                    whiteSpace: "nowrap",
                  }}
                >
                  RECOMMENDED
                </div>
              )}

              <div style={{ marginBottom: "22px" }}>
                <h2
                  style={{
                    color: "var(--heading)",
                    fontSize: "20px",
                    margin: "0 0 7px",
                  }}
                >
                  {plan.name}
                </h2>

                <p
                  style={{
                    color: "var(--muted)",
                    fontSize: "12px",
                    margin: 0,
                  }}
                >
                  {plan.subtitle}
                </p>
              </div>

              <div style={{ marginBottom: "12px" }}>
                <span
                  style={{
                    color: "var(--heading)",
                    fontSize: "32px",
                    fontWeight: 800,
                  }}
                >
                  {plan.price}
                </span>

                <span
                  style={{
                    color: "var(--muted)",
                    fontSize: "12px",
                    marginLeft: "6px",
                  }}
                >
                  {plan.period}
                </span>
              </div>

              <p
                style={{
                  color: "var(--muted)",
                  fontSize: "12px",
                  lineHeight: 1.6,
                  minHeight: "38px",
                  marginBottom: "23px",
                }}
              >
                {plan.description}
              </p>

              <div
                style={{
                  height: "1px",
                  background: "var(--border)",
                  marginBottom: "22px",
                }}
              />

              <p
                style={{
                  color: "var(--heading)",
                  fontSize: "12px",
                  fontWeight: 700,
                  marginBottom: "18px",
                }}
              >
                WHAT'S INCLUDED
              </p>

              <div style={{ flex: 1 }}>
                {plan.features.map((feature, index) => (
                  <div className="plan-feature" key={index}>
                    <span
                      style={{
                        color: "#16a34a",
                        fontWeight: 800,
                      }}
                    >
                      ✓
                    </span>

                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              <button
                className={`plan-select-button ${
                  isSelected || !plan.recommended
                    ? "secondary"
                    : "primary"
                }`}
                disabled={isSelected}
                onClick={() => selectPlan(plan.name)}
                style={{ marginTop: "25px" }}
              >
                {isSelected ? "✓ Current Selection" : plan.button}
              </button>
            </div>
          );
        })}
      </div>

      {/* IMPORTANT INFORMATION */}
      <div
        style={{
          marginTop: "25px",
          padding: "16px 18px",
          border: "1px solid var(--border)",
          borderRadius: "10px",
          background: "var(--surface-muted)",
          color: "var(--muted)",
          fontSize: "12px",
          lineHeight: 1.7,
        }}
      >
        <strong style={{ color: "var(--heading)" }}>
          Plan selection information
        </strong>

        <p style={{ margin: "6px 0 0" }}>
          Plan selection is currently a local demonstration.
          No payment is collected, and selecting a plan does not
          activate paid features or change backend usage limits.
        </p>
      </div>
    </div>
  );
}

export default Plans;