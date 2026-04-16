import React from 'react';
import { View, Text as RNText, StyleSheet } from 'react-native';
import { colors, spacing, radius, typography } from '@/theme';

// ─── Inline text parser ─────────────────────────────────────────────

type Segment = { text: string; bold?: boolean; code?: boolean };

function parseInline(raw: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /(\*\*(.+?)\*\*|`(.+?)`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: raw.slice(lastIndex, match.index) });
    }
    if (match[2]) {
      segments.push({ text: match[2], bold: true });
    } else if (match[3]) {
      segments.push({ text: match[3], code: true });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    segments.push({ text: raw.slice(lastIndex) });
  }

  return segments;
}

function InlineText({ text, style }: { text: string; style?: any }) {
  const segments = parseInline(text);
  return (
    <RNText style={[styles.bodyText, style]}>
      {segments.map((seg, i) => {
        if (seg.code) {
          return (
            <RNText key={i} style={styles.inlineCode}>
              {seg.text}
            </RNText>
          );
        }
        if (seg.bold) {
          return (
            <RNText key={i} style={styles.boldText}>
              {seg.text}
            </RNText>
          );
        }
        return <RNText key={i}>{seg.text}</RNText>;
      })}
    </RNText>
  );
}

// ─── Block views ─────────────────────────────────────────────────────

function TextBlockView({ block }: { block: any }) {
  const content: string = block.content ?? block.text ?? '';
  const paragraphs = content.split(/\n\n+/);

  return (
    <View style={styles.textBlock}>
      {paragraphs.map((para, pi) => {
        const lines = para.split('\n');
        const isBulletList = lines.every(
          (l) => l.trimStart().startsWith('- ') || l.trimStart().startsWith('* ') || l.trim() === '',
        );

        if (isBulletList) {
          const bullets = lines.filter(
            (l) => l.trimStart().startsWith('- ') || l.trimStart().startsWith('* '),
          );
          return (
            <View key={pi} style={styles.bulletList}>
              {bullets.map((b, bi) => (
                <View key={bi} style={styles.bulletRow}>
                  <RNText style={styles.bulletDot}>{'\u2022'}</RNText>
                  <InlineText
                    text={b.replace(/^\s*[-*]\s/, '')}
                    style={styles.bulletText}
                  />
                </View>
              ))}
            </View>
          );
        }

        return <InlineText key={pi} text={para} style={pi > 0 ? styles.paragraphGap : undefined} />;
      })}
    </View>
  );
}

function KeyTermView({ block }: { block: any }) {
  return (
    <View style={styles.keyTermCard}>
      <RNText style={styles.keyTermLabel}>KEY TERM</RNText>
      <RNText style={styles.keyTermTerm}>{block.term}</RNText>
      <RNText style={styles.keyTermDef}>{block.definition}</RNText>
      {block.example ? (
        <RNText style={styles.keyTermExample}>
          Example: {block.example}
        </RNText>
      ) : null}
    </View>
  );
}

const calloutColors: Record<string, string> = {
  info: '#60A5FA',
  warning: '#FBBF24',
  tip: '#34D399',
  example: '#F97066',
};

const calloutIcons: Record<string, string> = {
  info: '\u2139\uFE0F',
  warning: '\u26A0\uFE0F',
  tip: '\u2705',
  example: '\uD83D\uDCDD',
};

function CalloutView({ block }: { block: any }) {
  const kind: string = block.variant ?? block.callout_type ?? 'info';
  const borderColor = calloutColors[kind] ?? calloutColors.info;

  return (
    <View style={[styles.calloutCard, { borderLeftColor: borderColor }]}>
      <View style={styles.calloutHeader}>
        <RNText style={styles.calloutIcon}>{calloutIcons[kind] ?? calloutIcons.info}</RNText>
        {block.title ? (
          <RNText style={[styles.calloutTitle, { color: borderColor }]}>
            {block.title}
          </RNText>
        ) : null}
      </View>
      <InlineText text={block.body ?? block.content ?? ''} />
    </View>
  );
}

function ComparisonView({ block }: { block: any }) {
  const items: any[] = block.items ?? [];
  return (
    <View style={styles.comparisonContainer}>
      {items.map((item: any, idx: number) => (
        <View key={idx} style={styles.comparisonCard}>
          <RNText style={styles.comparisonTitle}>{item.title ?? item.name}</RNText>
          <InlineText text={item.description ?? item.content ?? ''} />
        </View>
      ))}
    </View>
  );
}

function TerminalView({ block }: { block: any }) {
  return (
    <View style={styles.terminalCard}>
      {block.language ? (
        <RNText style={styles.terminalLang}>{block.language}</RNText>
      ) : null}
      <RNText style={styles.terminalCode}>{block.code ?? block.content ?? ''}</RNText>
    </View>
  );
}

function DiagramView({ block }: { block: any }) {
  const nodes: any[] = block.nodes ?? [];
  const edges: any[] = block.edges ?? [];

  return (
    <View style={styles.diagramCard}>
      {block.title ? (
        <RNText style={styles.diagramTitle}>{block.title}</RNText>
      ) : null}

      {nodes.length > 0 && (
        <View style={styles.diagramNodes}>
          {nodes.map((n: any, i: number) => (
            <View key={i} style={styles.diagramNode}>
              <RNText style={styles.diagramNodeLabel}>{n.label ?? n.id}</RNText>
              {n.description ? (
                <RNText style={styles.diagramNodeDesc}>{n.description}</RNText>
              ) : null}
            </View>
          ))}
        </View>
      )}

      {edges.length > 0 && (
        <View style={styles.diagramEdges}>
          {edges.map((e: any, i: number) => (
            <RNText key={i} style={styles.diagramEdgeText}>
              {e.from ?? e.source} {'\u2192'} {e.to ?? e.target}
              {e.label ? ` (${e.label})` : ''}
            </RNText>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Main renderer ───────────────────────────────────────────────────

export default function ContentBlockRenderer({ block }: { block: any }) {
  switch (block.type) {
    case 'text':
      return <TextBlockView block={block} />;
    case 'key_term':
      return <KeyTermView block={block} />;
    case 'callout':
      return <CalloutView block={block} />;
    case 'comparison':
      return <ComparisonView block={block} />;
    case 'terminal':
      return <TerminalView block={block} />;
    case 'diagram':
      return <DiagramView block={block} />;
    default:
      return null;
  }
}

// ─── Styles ──────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Text block
  bodyText: {
    ...typography.body,
    color: colors.text,
    lineHeight: 22,
  },
  boldText: {
    fontWeight: '700',
    color: colors.text,
  },
  inlineCode: {
    fontFamily: 'monospace',
    backgroundColor: colors.elevated,
    color: colors.accent,
    paddingHorizontal: 4,
    borderRadius: 4,
    fontSize: 13,
  },
  textBlock: {
    gap: spacing.sm,
  },
  paragraphGap: {
    marginTop: spacing.sm,
  },
  bulletList: {
    gap: spacing.xs + 2,
    paddingLeft: spacing.sm,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bulletDot: {
    color: colors.accent,
    fontSize: 14,
    lineHeight: 22,
  },
  bulletText: {
    flex: 1,
  },

  // Key term
  keyTermCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  keyTermLabel: {
    ...typography.label,
    color: colors.accent,
    marginBottom: spacing.xs,
  },
  keyTermTerm: {
    ...typography.heading,
    color: colors.accent,
    fontWeight: '700',
  },
  keyTermDef: {
    ...typography.body,
    color: colors.text,
    lineHeight: 22,
  },
  keyTermExample: {
    ...typography.body,
    color: colors.muted,
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },

  // Callout
  calloutCard: {
    backgroundColor: colors.card,
    borderLeftWidth: 4,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  calloutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  calloutIcon: {
    fontSize: 16,
  },
  calloutTitle: {
    ...typography.heading,
    fontSize: 15,
    fontWeight: '600',
  },

  // Comparison
  comparisonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  comparisonCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  comparisonTitle: {
    ...typography.heading,
    fontSize: 15,
    color: colors.accent,
  },

  // Terminal
  terminalCard: {
    backgroundColor: '#0D1117',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  terminalLang: {
    ...typography.caption,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  terminalCode: {
    fontFamily: 'monospace',
    fontSize: 13,
    color: '#E6EDF3',
    lineHeight: 20,
  },

  // Diagram
  diagramCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  diagramTitle: {
    ...typography.heading,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  diagramNodes: {
    gap: spacing.sm,
  },
  diagramNode: {
    backgroundColor: colors.elevated,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  diagramNodeLabel: {
    ...typography.body,
    fontWeight: '600',
    color: colors.accent,
  },
  diagramNodeDesc: {
    ...typography.caption,
    color: colors.secondary,
    marginTop: 2,
  },
  diagramEdges: {
    gap: spacing.xs,
    paddingLeft: spacing.sm,
  },
  diagramEdgeText: {
    ...typography.caption,
    color: colors.secondary,
    lineHeight: 18,
  },
});
