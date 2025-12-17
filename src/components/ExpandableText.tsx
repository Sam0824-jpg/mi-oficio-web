"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

interface ExpandableTextProps {
  content: string;
  maxLength?: number;
}

export function ExpandableText({ content, maxLength = 150 }: ExpandableTextProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (content.length <= maxLength) {
    return <p className="text-base whitespace-pre-wrap leading-relaxed">{content}</p>;
  }

  return (
    <div className="text-base whitespace-pre-wrap leading-relaxed">
      {isExpanded ? content : `${content.slice(0, maxLength)}...`}
      <Button
        variant="link"
        size="sm"
        onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(!isExpanded)
        }}
        className="px-0 ml-1 h-auto font-semibold text-primary"
      >
        {isExpanded ? "Ver menos" : "Ver más"}
      </Button>
    </div>
  );
}
