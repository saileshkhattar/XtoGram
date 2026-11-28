import { Paragraph } from "@shopify/react-native-skia";
import { buildBodyTextLayout } from "../../../skia/paragraphs";
import type { ElementRenderProps, ElementVariant, ElementVariantProps } from "../../types";

function measure({ data, width, fontMgr, fontScale, fontFamily }: ElementVariantProps): number {
  if (!data.text.trim()) return 0;
  return buildBodyTextLayout(fontMgr, data.text, width, undefined, fontScale, fontFamily).height;
}

function Render({ data, x, y, width, palette, fontMgr, fontScale, fontFamily, contentAlign }: ElementRenderProps) {
  const layout = buildBodyTextLayout(fontMgr, data.text, width, palette.textPrimary, fontScale, fontFamily, contentAlign);
  return <Paragraph paragraph={layout.paragraph} x={x} y={y} width={width} />;
}

export const BodyTextDefault: ElementVariant = { measure, Render };
