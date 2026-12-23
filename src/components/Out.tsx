import React from "react";

export default function Out({ href, children, className = "link" }: { href: string; children: React.ReactNode; className?: string }) {
  const external = !/^(mailto:|#)/.test(href);
  return (
    <a href={href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}
