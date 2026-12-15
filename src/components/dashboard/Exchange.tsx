
import { useState, useId } from "react";
import {
  ArrowRight,
  RefreshCw,
  ChevronDown,
} from "lucide-react";

const currencies = {
  USD: { symbol: "$", color: "#2875ed", rate: 1 },
  BTC: { symbol: "₿", color: "#f59b32", rate: 53260.2 },
  ETH: { symbol: "♦", color: "#8b70ef", rate: 1643.8 },
  USDT: { symbol: "₮", color: "#20bb99", rate: 0.9999 },
};

type Currency = keyof typeof currencies;

interface CurrencyInputProps {
  label: string;
  amount: string;
  currency: Currency;
  onAmountChange: (value: string) => void;
  onCurrencyChange: (value: Currency) => void;
}

const CurrencyInput = ({
  label,
  amount,
  currency,
  onAmountChange,
  onCurrencyChange,
}: CurrencyInputProps) => {
  const id = useId();
  const coin = currencies[currency];

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-sm text-[#777b8c]"
      >
        {label}
      </label>

      <div className="flex h-12 items-center rounded-full border border-[#353945] bg-[#252832] px-4 transition-colors focus-within:border-blue-500">

        {/* Amount */}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={amount}
          onChange={(e) => {
            if (/^\d*\.?\d*$/.test(e.target.value)) {
              onAmountChange(e.target.value);
            }
          }}
          className="w-full min-w-0 bg-transparent text-sm text-white outline-none"
          placeholder="0.00"
        />

        {/* Currency selector */}
        <div className="relative flex shrink-0 items-center gap-2 border-l border-[#383b46] pl-3">
          <span
            className="flex size-6 items-center justify-center rounded-full text-sm font-bold text-white"
            style={{ backgroundColor: coin.color }}
          >
            {coin.symbol}
          </span>

          <ChevronDown
            size={15}
            className="text-gray-300"
          />

          <select
            aria-label={`${label} currency`}
            value={currency}
            onChange={(e) =>
              onCurrencyChange(e.target.value as Currency)
            }
            className="absolute inset-0 w-full cursor-pointer opacity-0"
          >
            {Object.keys(currencies).map((code) => (
              <option
                key={code}
                value={code}
                className="bg-[#252832] text-white"
              >
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

interface ExchangeCardProps {
  onExchange?: (quote: {
    getCurrency: Currency;
    payCurrency: Currency;
    getAmount: number;
    payAmount: number;
  }) => void;
}

export default function ExchangeCard({
  onExchange,
}: ExchangeCardProps) {
  const [getCurrency, setGetCurrency] =
    useState<Currency>("USD");

  const [payCurrency, setPayCurrency] =
    useState<Currency>("BTC");

  const [amount, setAmount] = useState("5000");
  const [message, setMessage] = useState("");

  const exchangeRate =
    currencies[payCurrency].rate /
    currencies[getCurrency].rate;

  const getAmount = Number(amount) || 0;
  const payAmount = getAmount / exchangeRate;

  const formatAmount = (value: number) =>
    Number(value.toFixed(8)).toString();

  const handleSwap = () => {
    setGetCurrency(payCurrency);
    setPayCurrency(getCurrency);
    setAmount(formatAmount(payAmount));
    setMessage("");
  };

  const handleExchange = () => {
    if (getAmount <= 0 || getCurrency === payCurrency) {
      return;
    }

    onExchange?.({
      getCurrency,
      payCurrency,
      getAmount,
      payAmount,
    });

    setMessage("Exchange quote calculated.");
  };

  return (
    <section className="flex w-full max-w-[280px] flex-col gap-5 rounded-xl bg-[#1e1e24] p-5 shadow-lg">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-base font-semibold text-white">
          Exchange
        </h1>

        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap currencies"
          className="cursor-pointer text-gray-400 transition-colors hover:text-white"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {/* Exchange rate */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-1.5">
          <span className="font-semibold text-white">
            1
          </span>
          <span className="text-xs text-gray-400">
            {payCurrency}
          </span>
        </div>

        <ArrowRight
          size={18}
          className="shrink-0 text-gray-400"
        />

        <div className="flex items-baseline gap-1.5">
          <span className="text-base font-semibold text-white">
            {exchangeRate.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 6,
            })}
          </span>

          <span className="text-xs text-gray-400">
            {getCurrency}
          </span>
        </div>
      </div>

      {/* Get amount */}
      <CurrencyInput
        label="Get"
        amount={amount}
        currency={getCurrency}
        onAmountChange={(value) => {
          setAmount(value);
          setMessage("");
        }}
        onCurrencyChange={(value) => {
          setGetCurrency(value);
          setMessage("");
        }}
      />

      {/* Pay amount */}
      <CurrencyInput
        label="Pay"
        amount={formatAmount(payAmount)}
        currency={payCurrency}
        onAmountChange={(value) => {
          setAmount(
            formatAmount(Number(value) * exchangeRate)
          );
          setMessage("");
        }}
        onCurrencyChange={(value) => {
          setPayCurrency(value);
          setMessage("");
        }}
      />

      {/* Exchange button */}
      <div className="mt-auto">
        <button
            type="button"
            onClick={handleExchange}
            disabled={
            getAmount <= 0 || getCurrency === payCurrency
            }
            className="h-12 w-full cursor-pointer rounded-full bg-gradient-to-r from-[#0754e9] to-[#246cf0] text-sm font-semibold text-white shadow-[0_0_15px_#1260e925] transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
            Exchange
        </button>
      </div>

      {message && (
        <p
          role="status"
          className="text-center text-xs text-teal-400"
        >
          {message}
        </p>
      )}
    </section>
  );
}
