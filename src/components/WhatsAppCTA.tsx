"use client";
import type { ReactNode } from "react";
import { productMessage, whatsapp } from "@/lib/links";
import { track } from "@/lib/track";

type Props = {
  children?: ReactNode;
  className?: string;
  place: string;
  item?: string;
  options?: { label: string; value: string }[];
  message?: string;
};
export function WhatsAppCTA({ children = "Order on WhatsApp", className = "btn btn-gold", place, item, options = [], message }: Props) {
  return (
    <a
      className={className}
      href={whatsapp(message ?? (item ? productMessage(item, options) : undefined))}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("whatsapp", { place, item: item ?? "general" })}
    >
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
        <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2a8.200 8.200 0 0 1-4.200-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.2-.4.7-1.300v-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200c0 1.300.9 2.500 1 2.700s1.900 2.900 4.600 4c1.700.7 2.400.8 3.200.7.500-.1 1.500-.6 1.700-1.200s.2-1.100.2-1.200-.2-.2-.5-.3Z" />
      </svg>
      <span>{children}</span>
    </a>
  );
}
