"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ColorField, LinkField, TextField, TextareaField } from "@/components/editor/fields";
import { ImageField } from "@/components/editor/MediaFields";
import OpeningFields from "@/components/editor/OpeningFields";
import {
  VISUAL_SOURCES,
  applyEdits,
  decodeText,
  decodeUrl,
  encodeSlotUrl,
  encodeText,
  expandHex,
  scanSource,
  withSources,
} from "@/lib/templates/visual-edit";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";

/** Au-delà, un texte s'édite dans une zone multi-ligne. */
const LONG_TEXT = 70;

const IMAGE_EXTENSION = /\.(avif|gif|jpe?g|png|svg|webp)(\?|#|$)/i;

/** Libellé lisible d'un emplacement, d'après la balise qui le contient. */
function slotLabel(slot, t) {
  if (slot.kind === "url") {
    if (slot.attribute === "href") return t("portal.editor.visual.link");
    return t("portal.editor.visual.image");
  }
  const tag = slot.tag || "";
  if (/^h[1-6]$/.test(tag)) return t("portal.editor.visual.heading");
  if (tag === "button") return t("portal.editor.visual.button");
  if (tag === "a") return t("portal.editor.visual.link_text");
  if (tag === "li") return t("portal.editor.visual.list_item");
  if (tag === "p") return t("portal.editor.visual.paragraph");
  return t("portal.editor.visual.text");
}

/**
 * Ce que remplacera chaque jeton d'un texte : « {{GUEST_NAME}} : Nom de
 * l'invité ». Un jeton inconnu reste sans explication.
 */
function tokenHint(text, t) {
  const names = new Set([...text.matchAll(/\{\{([A-Z_]+)\}\}/g)].map(([, name]) => name));
  const lines = [...names].flatMap((name) => {
    const key = `portal.editor.code.variables.${name}`;
    const meaning = t(key);
    if (meaning === key) return [];
    const line = t("portal.editor.visual.token");
    return line.replace("{token}", `{{${name}}}`).replace("{meaning}", meaning);
  });
  return dotted(lines) || undefined;
}

/** « HERO IMAGE » → « Hero image » ; un titre en casse normale reste tel quel. */
function groupTitle(title) {
  return title === title.toUpperCase()
    ? title.charAt(0) + title.slice(1).toLowerCase()
    : title;
}

/**
 * Un lien vers une image s'édite comme une image, les autres comme du texte.
 * `url` est l'adresse d'origine décodée (voir decodeUrl).
 */
function isImage(slot, url) {
  return (
    slot.attribute !== "href" ||
    IMAGE_EXTENSION.test(url) ||
    url.includes("images.unsplash.com")
  );
}

/**
 * Édition sans code d'un template code : textes, images, liens et couleurs,
 * de l'écran d'ouverture jusqu'au pied de page.
 *
 * Le code d'origine est figé au montage ; chaque saisie est rejouée dessus
 * (applyEdits), si bien que la structure du template n'est jamais touchée.
 * Le serveur le vérifie d'ailleurs pour les non-admins (isVisualEdit).
 *
 * @param {object}   props.template  config `{ type: "code", … }`
 * @param {function} props.onChange  reçoit une mise à jour fonctionnelle
 */
export default function VisualCodeEditor({ template, onChange }) {
  const { t } = useTranslation();

  // Le code de départ : les emplacements sont repérés une fois pour toutes.
  const [base] = useState(template);
  const sources = useMemo(
    () =>
      VISUAL_SOURCES.map((source) => {
        const text = source.get(base) ?? "";
        return { ...source, text, slots: scanSource(source.kind, text) };
      }).filter((source) => source.text),
    [base],
  );

  // Valeurs saisies : `${source}:${index}` → valeur lisible ; couleurs par
  // valeur d'origine (#rrggbb), appliquées à toutes leurs occurrences.
  const [values, setValues] = useState({});
  const [colors, setColors] = useState({});

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Rejoue les saisies sur le code d'origine et remonte le résultat.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const next = {};
    for (const source of sources) {
      const edits = {};
      source.slots.forEach((slot, index) => {
        const key = `${source.key}:${index}`;
        if (slot.kind === "color") {
          const replacement = colors[expandHex(slot.value)];
          if (replacement) edits[index] = replacement;
        } else if (key in values) {
          edits[index] =
            slot.kind === "text"
              ? encodeText(values[key])
              : encodeSlotUrl(values[key], source.kind === "html");
        }
      });
      next[source.key] = applyEdits(source.text, source.slots, edits);
    }
    onChangeRef.current((previous) => withSources(previous, next));
  }, [sources, values, colors]);

  const groups = useMemo(() => {
    const result = [];
    const byId = new Map();
    for (const source of sources) {
      const isOpening = source.key.startsWith("opening");
      source.slots.forEach((slot, index) => {
        if (slot.kind === "color") return;
        if (slot.kind === "text" && !slot.meaningful) return;
        // Adresse lisible, d'après la valeur d'origine : décider entre image
        // et lien en cours de frappe ferait perdre le focus.
        const url =
          slot.kind === "url"
            ? decodeUrl(slot.value, source.kind === "html")
            : undefined;
        // Seules les adresses web s'éditent ici, plus les images vides
        // (retirées), pour pouvoir en remettre une. Liens mailto:, tel:,
        // ancres, chemins relatifs et références internes d'une texture SVG
        // (`filter='url(%23n)'`) restent au code.
        if (
          slot.kind === "url" &&
          !(url ? /^https?:/.test(url) : isImage(slot, url))
        ) {
          return;
        }
        const id = isOpening
          ? "opening"
          : source.kind === "css"
            ? "backgrounds"
            : `group:${slot.group || ""}`;
        if (!byId.has(id)) {
          const group = {
            id,
            title: isOpening
              ? t("portal.editor.sections.opening")
              : source.kind === "css"
                ? t("portal.editor.visual.backgrounds")
                : slot.group || t("portal.editor.visual.content"),
            items: [],
          };
          byId.set(id, group);
          result.push(group);
        }
        byId
          .get(id)
          .items.push({ key: `${source.key}:${index}`, slot, source, url });
      });
    }
    return result;
  }, [sources, t]);

  // Couleurs distinctes, les plus utilisées d'abord.
  const palette = useMemo(() => {
    const counts = new Map();
    for (const source of sources) {
      for (const slot of source.slots) {
        if (slot.kind !== "color") continue;
        const hex = expandHex(slot.value);
        counts.set(hex, (counts.get(hex) ?? 0) + 1);
      }
    }
    return [...counts]
      .sort((a, b) => b[1] - a[1])
      .map(([hex, count]) => ({ hex, count }));
  }, [sources]);

  function valueOf(item) {
    if (item.key in values) return values[item.key];
    return item.slot.kind === "text" ? decodeText(item.slot.value) : item.url;
  }

  function setValue(key, next) {
    setValues((previous) => ({ ...previous, [key]: next }));
  }

  function renderItem(item) {
    const { slot, key } = item;
    const label = slotLabel(slot, t);
    const value = valueOf(item);

    if (slot.kind === "url") {
      if (isImage(slot, item.url)) {
        return (
          <ImageField
            key={key}
            label={label}
            value={value}
            onChange={(next) => setValue(key, next)}
          />
        );
      }
      return (
        <LinkField
          key={key}
          label={label}
          value={value}
          onChange={(next) => setValue(key, next)}
        />
      );
    }

    const original = decodeText(slot.value);
    const hint = tokenHint(original, t);
    // D'après le texte d'origine : basculer en cours de frappe ferait perdre
    // le focus.
    if (original.length > LONG_TEXT) {
      return (
        <TextareaField
          key={key}
          label={label}
          value={value}
          hint={hint}
          onChange={(next) => setValue(key, next)}
        />
      );
    }
    return (
      <TextField
        key={key}
        label={label}
        hint={hint}
        value={value}
        onChange={(next) => setValue(key, next)}
      />
    );
  }

  const hasOpeningCode = Boolean(template.openingCode?.html);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto lg:pr-2">
      <p className="text-sm leading-relaxed text-ink-300">{t("portal.editor.visual.intro")}</p>

      <Accordion
        type="multiple"
        defaultValue={["opening"]}
        className="mt-3 border-t border-ink-700"
      >
        {/* Ouverture standard : ses réglages. Écrite en code : ses textes
            sont dans le groupe « opening » ci-dessous, seul le monogramme
            reste un réglage. */}
        <AccordionItem value="opening">
          <AccordionTrigger>
            {t("portal.editor.sections.opening")}
          </AccordionTrigger>
          <AccordionContent className="max-w-none space-y-5 pr-1">
            <OpeningFields
              value={template.opening}
              only={hasOpeningCode ? ["monogram"] : undefined}
              onChange={(opening) =>
                onChange((previous) => ({ ...previous, opening }))
              }
            />
            {groups
              .filter((group) => group.id === "opening")
              .flatMap((group) => group.items.map(renderItem))}
          </AccordionContent>
        </AccordionItem>

        {palette.length > 0 && (
          <AccordionItem value="colors">
            <AccordionTrigger>
              {t("portal.editor.visual.colors")}
            </AccordionTrigger>
            <AccordionContent className="max-w-none pr-1">
              <p className="mb-5 text-xs leading-relaxed text-ink-400">
                {t("portal.editor.visual.colors_hint")}
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                {palette.map(({ hex, count }) => (
                  <ColorField
                    key={hex}
                    label={dotted([t("portal.editor.visual.color"), `${count}×`])}
                    value={colors[hex] ?? hex}
                    onChange={(next) =>
                      setColors((previous) => ({ ...previous, [hex]: next }))
                    }
                  />
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {groups
          .filter((group) => group.id !== "opening")
          .map((group) => (
            <AccordionItem key={group.id} value={group.id}>
              <AccordionTrigger>
                <span className="min-w-0 wrap-break-word">{groupTitle(group.title)}</span>
              </AccordionTrigger>
              <AccordionContent className="max-w-none space-y-5 pr-1">
                {group.items.map(renderItem)}
              </AccordionContent>
            </AccordionItem>
          ))}
      </Accordion>
    </div>
  );
}
