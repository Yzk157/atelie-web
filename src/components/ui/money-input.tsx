"use client";

import { Input } from "./field";

/** Campo de valor em reais. Guarda o texto digitado; converta com parseMoney ao salvar. */
export function MoneyInput(props: Omit<React.ComponentProps<typeof Input>, "icon" | "inputMode">) {
  return <Input {...props} inputMode="decimal" icon={<span className="text-sm font-medium">R$</span>} placeholder={props.placeholder ?? "0,00"} />;
}
