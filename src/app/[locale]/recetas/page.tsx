import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/lib/recipes/types";
import { recipes, getRecipeContent } from "@/lib/recipes/data";
import { RecipeCard } from "@/components/recipe-card";
import { MealTimeBanner, type MealCategory } from "@/components/meal-time-banner";
import { getAccessStatus } from "@/lib/access/purchase-status";
import { redirect } from "@/i18n/navigation";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({
    locale,
    pathname: "/recetas",
    title: t("recipesTitle"),
    description: t("privateDescription"),
    noindex: true,
  });
}

const CATEGORY_ORDER = ["entrada", "almuerzo", "cena", "postre"] as const;

export default async function RecipesIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const access = await getAccessStatus();
  // Without a purchase the sales page lives at "/" only (no duplicate copy here).
  if (!access.hasAccess) {
    redirect({ href: "/", locale });
  }

  const t = await getTranslations({ locale, namespace: "recipesIndex" });
  const tCategory = await getTranslations({ locale, namespace: "category" });
  const tMealBanner = await getTranslations({ locale, namespace: "mealBanner" });

  const recipesByCategory = Object.fromEntries(
    CATEGORY_ORDER.map((category) => [
      category,
      recipes
        .filter((r) => r.category === category)
        .map((r) => ({ slug: r.slug, title: getRecipeContent(r, locale as Locale).content.title })),
    ])
  ) as Record<MealCategory, { slug: string; title: string }[]>;

  const categoryLabels = Object.fromEntries(
    CATEGORY_ORDER.map((category) => [category, tCategory(category)])
  ) as Record<MealCategory, string>;

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <p className="text-xs font-semibold uppercase tracking-wide text-terracotta">
        {t("eyebrow")}
      </p>
      <h1 className="mt-2 max-w-xl font-display text-3xl font-semibold tracking-tight text-balance">
        {t("title")}
      </h1>
      <p className="mt-3 max-w-xl text-cacao-soft">{t("subtitle")}</p>

      <div className="mt-8">
        <MealTimeBanner
          recipesByCategory={recipesByCategory}
          categoryLabels={categoryLabels}
          labels={{
            eyebrow: tMealBanner("eyebrow"),
            suggestion: tMealBanner.raw("suggestion"),
            cta: tMealBanner("cta"),
          }}
        />
      </div>

      {CATEGORY_ORDER.map((category, categoryIndex) => {
        const items = recipes.filter((r) => r.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category} className="mt-12">
            <h2 className="font-display text-xl italic font-medium text-sage-deep">
              {tCategory(category)}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2">
              {items.map((recipe, i) => (
                <RecipeCard
                  key={recipe.slug}
                  recipe={recipe}
                  locale={locale as Locale}
                  priority={categoryIndex === 0 && i < 2}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
