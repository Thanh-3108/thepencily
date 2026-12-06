import React from "react";
import {
  PencilyAssistantDrawer,
  type PencilyAssistantDrawerProps,
  type QuestionFixPayload,
} from "./PencilyAssistantDrawer";

export type { QuestionFixPayload };

export type SATAssistantDrawerProps = Omit<PencilyAssistantDrawerProps, "mode">;

export const SATAssistantDrawer: React.FC<SATAssistantDrawerProps> = (
  props
) => {
  return <PencilyAssistantDrawer {...props} mode="sat" />;
};
