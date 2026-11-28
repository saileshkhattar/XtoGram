import { Paragraph } from "@shopify/react-native-skia";
import { buildQuoteTextLayout } from "../../../skia/paragraphs";
import type { ElementRenderProps, ElementVariant, ElementVariantProps } from "../../types";

function measure({ data, width, palette, fontMgr, fontScale, fontFamily }: ElementVariantProps): number {
  if (!data.text.trim()) return 0;
  return buildQuoteTextLayout(fontMgr, data.text, width, palette.textPrimary, fontScale, fontFamily).height;
}

function Render({ data, x, y, width, palette, fontMgr, fontScale, fontFamily, contentAlign }: ElementRenderProps) {
  const layout = buildQuoteTextLayout(fontMgr, data.text, width, palette.textPrimary, fontScale, fontFamily, contentAlign);
  return <Paragraph paragraph={layout.paragraph} x={x} y={y} width={width} />;
}

export const BodyTextQuote: ElementVariant = { measure, Render };
