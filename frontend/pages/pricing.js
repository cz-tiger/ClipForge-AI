import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { subscription } from "../lib/api";

const plans = [
  {
    name: "Free",
    price: "$0",
    credits: 3,
    features: ["3 script generations", "Basic template"],
  },
  {
    name: "Pro",
    price: "$9.99",
    credits: "Unlimited",
    features: [
      "Unlimited generations",
      "Advanced templates",
      "Priority support",
    ],
    popular: true,
  },
  {
    name: "Enterprise",
    price: "$29.99",
    credits: "Unlimited",
    features: [
      "Everything in Pro",
      "Team accounts",
      "Custom templates",
      "API access",
    ],
  },
];

export default function Pricing() {
  const { user } = useAuth();

  const handleSubscribe = async () => {
    try {
      const data = await subscription.createCheckout();
      window.location.href = data.url;
    } catch (err) {
      alert("Subscription error: " + err.message);
    }
  };

  return (
    <div className="max-6xl mx-auto px-4 pt-24 pb-20">
      <h1 className="text-4xl font-bold text-center mb-4">Pricing</h1>
      <p className="text-gray-400 text-center mb-12 max-w-xl mx-auto">
        Start for free, upgrade when you need more.
      </p>

      <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`rounded-xl p-6 border ${
              plan.popular
                ? "border-purple-500 bg-gray-900 ring-1 ring-purple-500"
                : "border-gray-800 bg-gray-900"
            }`}
          >
            {plan.popular && (
              <span className="text-xs font-semibold text-purple-400 mb-2 block">
                MOST POPULAR
              </span>
            )}
            <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
            <p className="text-3xl font-bold mb-4">
              {plan.price}
              <span className="text-sm font-normal text-gray-400">
                {plan.price !== "$0" ? "/month" : ""}
              </span>
            </p>
            <p className="text-sm text-gray-400 mb-6">
              {plan.credits} scripts
            </p>
            <ul className="space-y-3 mb-8">
              {plan.features.map((f) => (
                <li key={f} className="text-sm text-gray-300 flex items-center gap-2">
                  <span className="text-purple-400">✓</span> {f}
                </li>
              ))}
            </ul>
            {plan.name === "Free" ? (
              <Link
                href={user ? "/dashboard" : "/register"}
                className="block text-center w-full border border-gray-600 hover:bg-gray-800 py-3 rounded-lg font-medium transition"
              >
                {user ? "Go to Dashboard" : "Start Free"}
              </Link>
            ) : (
              <button
                onClick={user ? handleSubscribe : undefined}
                disabled={!user}
                className="w-full bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 disabled:text-gray-500 py-3 rounded-lg font-medium transition"
              >
                {user ? "Subscribe" : "Login to Subscribe"}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
