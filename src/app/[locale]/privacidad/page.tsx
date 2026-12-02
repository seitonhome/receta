import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/lib/recipes/types";
import { SUPPORT_EMAIL } from "@/lib/support";
import { formatDate } from "@/lib/format-date";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const LAST_UPDATED = "2026-12-02";

type Content = { title: string; description: string; updated: string; sections: { heading: string; body: string }[] };

const CONTENT: Record<Locale, Content> = {
  es: {
    title: "Política de tratamiento de datos",
    description: "Qué datos personales usa Comidas que te Cuidan, para qué, con quién se comparten y cómo ejercer tus derechos (Ley 1581 de 2012).",
    updated: "Última actualización",
    sections: [
      {
        heading: "1. Quién trata tus datos",
        body: `Comidas que te Cuidan es responsable del tratamiento de tus datos personales, conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013 de Colombia. Para cualquier tema de datos escríbenos a ${SUPPORT_EMAIL}.`,
      },
      {
        heading: "2. Qué datos usamos",
        body: "Tu correo electrónico (para enviarte el código de acceso y reconocer tu compra), el estado de tu compra que nos informa Hotmart, las recetas que guardas como favoritas y lo que agregas a tu lista de compras. Por seguridad registramos la dirección IP desde la que se pide un código, para frenar abusos, y la borramos a las 24 horas. El país que eliges para los precios de referencia y tu decisión sobre cookies se guardan solo en tu navegador.",
      },
      {
        heading: "3. Para qué los usamos",
        body: "Para darte acceso al recetario, guardar tus favoritos y tu lista entre visitas, proteger el inicio de sesión contra abusos y responderte si nos escribes. Si aceptas las cookies de medición, también para saber qué anuncios de Meta traen visitas al sitio. No vendemos tus datos.",
      },
      {
        heading: "4. Con quién los compartimos",
        body: "Con proveedores que nos ayudan a operar el producto y solo para eso: Hotmart (procesa el pago), Supabase (base de datos y envío del código), Vercel (alojamiento del sitio y estadísticas de visitas sin cookies) y Cloudflare (verificación anti-bots del formulario de ingreso, si está activa). Si aceptas las cookies de medición, Meta recibe datos de navegación a través de su píxel. Algunos de estos proveedores guardan los datos fuera de Colombia, por ejemplo en Estados Unidos; al darnos tu autorización aceptas esa transferencia.",
      },
      {
        heading: "5. Cookies",
        body: "Usamos cookies necesarias para mantener tu sesión y recordar tu idioma. El píxel de Meta, que usa sus propias cookies, solo se carga si lo aceptas en el aviso de cookies. Puedes cambiar tu decisión borrando los datos de este sitio en tu navegador: el aviso volverá a aparecer.",
      },
      {
        heading: "6. Tus derechos",
        body: `Puedes conocer, actualizar, rectificar y pedir que borremos tus datos, pedir prueba de tu autorización, revocarla y presentar quejas ante la Superintendencia de Industria y Comercio. Escríbenos a ${SUPPORT_EMAIL}: respondemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles, como indica la ley. Si estás en la Unión Europea, también tienes los derechos del RGPD.`,
      },
      {
        heading: "7. Seguridad",
        body: "Tus favoritos y tu lista de compras solo los puede ver y cambiar tu propia cuenta. Esa regla se aplica en la base de datos, no solo en la pantalla.",
      },
      {
        heading: "8. Cambios a esta política",
        body: "Si cambiamos algo importante, actualizaremos la fecha de arriba y, si el cambio afecta el uso de tus datos, te pediremos de nuevo la autorización.",
      },
    ],
  },
  en: {
    title: "Privacy policy",
    description: "What personal data Meals that Care uses, why, who it's shared with and how to exercise your rights.",
    updated: "Last updated",
    sections: [
      {
        heading: "Official version",
        body: "The Spanish version of this policy is the official one; this translation is provided as a courtesy.",
      },
      {
        heading: "1. Who handles your data",
        body: `Meals that Care is the data controller under Colombia's Law 1581 of 2012 and Decree 1377 of 2013. For anything related to your data, write to ${SUPPORT_EMAIL}.`,
      },
      {
        heading: "2. What data we use",
        body: "Your email address (to send your access code and match your purchase), your purchase status as reported by Hotmart, the recipes you save as favorites and what you add to your shopping list. For security we log the IP address a code is requested from, to stop abuse, and delete it after 24 hours. The country you pick for reference prices and your cookie choice are stored only in your browser.",
      },
      {
        heading: "3. What we use it for",
        body: "To give you access to the recipes, keep your favorites and list between visits, protect sign-in against abuse and reply if you write to us. If you accept measurement cookies, also to see which Meta ads bring visitors to the site. We don't sell your data.",
      },
      {
        heading: "4. Who we share it with",
        body: "Only with providers that help us run the product: Hotmart (payment), Supabase (database and sending the code), Vercel (hosting and cookie-free visit statistics) and Cloudflare (anti-bot check on the sign-in form, when enabled). If you accept measurement cookies, Meta receives browsing data through its pixel. Some of these providers store data outside Colombia, for example in the United States; by giving your consent you accept that transfer.",
      },
      {
        heading: "5. Cookies",
        body: "We use necessary cookies to keep you signed in and remember your language. The Meta pixel, which sets its own cookies, only loads if you accept it in the cookie notice. You can change your choice by clearing this site's data in your browser: the notice will appear again.",
      },
      {
        heading: "6. Your rights",
        body: `You can access, update, correct and ask us to delete your data, ask for proof of your consent, withdraw it, and file a complaint with Colombia's Superintendence of Industry and Commerce. Write to ${SUPPORT_EMAIL}: we answer requests within 10 business days and complaints within 15 business days. If you are in the European Union, you also have your GDPR rights.`,
      },
      {
        heading: "7. Security",
        body: "Your favorites and shopping list can only be seen and changed from your own account. That rule is enforced in the database, not just on screen.",
      },
      {
        heading: "8. Changes to this policy",
        body: "If we change anything important we'll update the date above and, if it affects how your data is used, ask for your consent again.",
      },
    ],
  },
  fr: {
    title: "Politique de confidentialité",
    description: "Quelles données personnelles Des Repas qui Prennent Soin utilise, pourquoi, avec qui elles sont partagées et comment exercer vos droits.",
    updated: "Dernière mise à jour",
    sections: [
      {
        heading: "Version officielle",
        body: "La version espagnole de cette politique fait foi ; cette traduction est fournie à titre de courtoisie.",
      },
      {
        heading: "1. Qui traite vos données",
        body: `Des Repas qui Prennent Soin est responsable du traitement de vos données au sens de la loi colombienne 1581 de 2012 et du décret 1377 de 2013. Pour toute question sur vos données, écrivez à ${SUPPORT_EMAIL}.`,
      },
      {
        heading: "2. Quelles données nous utilisons",
        body: "Votre adresse courriel (pour vous envoyer le code d'accès et retrouver votre achat), le statut de votre achat transmis par Hotmart, les recettes que vous enregistrez en favoris et ce que vous ajoutez à votre liste de courses. Par sécurité, nous enregistrons l'adresse IP depuis laquelle un code est demandé, pour bloquer les abus, et nous l'effaçons au bout de 24 heures. Le pays choisi pour les prix de référence et votre choix sur les cookies restent uniquement dans votre navigateur.",
      },
      {
        heading: "3. À quoi elles servent",
        body: "À vous donner accès aux recettes, garder vos favoris et votre liste d'une visite à l'autre, protéger la connexion contre les abus et vous répondre si vous nous écrivez. Si vous acceptez les cookies de mesure, aussi à savoir quelles publicités Meta amènent des visiteurs. Nous ne vendons pas vos données.",
      },
      {
        heading: "4. Avec qui nous les partageons",
        body: "Uniquement avec les prestataires qui nous aident à faire fonctionner le produit : Hotmart (paiement), Supabase (base de données et envoi du code), Vercel (hébergement et statistiques de visites sans cookies) et Cloudflare (vérification anti-robots du formulaire de connexion, lorsqu'elle est active). Si vous acceptez les cookies de mesure, Meta reçoit des données de navigation via son pixel. Certains de ces prestataires stockent les données hors de Colombie, par exemple aux États-Unis ; en donnant votre accord, vous acceptez ce transfert.",
      },
      {
        heading: "5. Cookies",
        body: "Nous utilisons des cookies nécessaires pour garder votre session et retenir votre langue. Le pixel Meta, qui dépose ses propres cookies, ne se charge que si vous l'acceptez dans l'avis sur les cookies. Vous pouvez changer d'avis en effaçant les données de ce site dans votre navigateur : l'avis réapparaîtra.",
      },
      {
        heading: "6. Vos droits",
        body: `Vous pouvez accéder à vos données, les mettre à jour, les rectifier et en demander la suppression, demander la preuve de votre accord, le retirer et déposer une plainte auprès de la Surintendance de l'industrie et du commerce de Colombie. Écrivez à ${SUPPORT_EMAIL} : nous répondons aux demandes sous 10 jours ouvrables et aux réclamations sous 15 jours ouvrables. Si vous êtes dans l'Union européenne, vous disposez aussi de vos droits au titre du RGPD.`,
      },
      {
        heading: "7. Sécurité",
        body: "Vos favoris et votre liste de courses ne peuvent être vus et modifiés que depuis votre propre compte. Cette règle est appliquée dans la base de données, pas seulement à l'écran.",
      },
      {
        heading: "8. Modifications",
        body: "Si nous changeons quelque chose d'important, nous mettrons à jour la date ci-dessus et, si cela touche l'usage de vos données, nous vous redemanderons votre accord.",
      },
    ],
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const c = CONTENT[(hasLocale(routing.locales, locale) ? locale : "es") as Locale];
  return pageMetadata({ locale, pathname: "/privacidad", title: c.title, description: c.description });
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const content = CONTENT[locale as Locale];

  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <h1 className="font-display text-2xl font-semibold tracking-tight">{content.title}</h1>
      <p className="mt-2 text-xs text-cacao-soft">
        {content.updated}: {formatDate(LAST_UPDATED, locale)}
      </p>

      <div className="mt-10 flex flex-col gap-8">
        {content.sections.map((section) => (
          <div key={section.heading}>
            <h2 className="font-display text-base font-semibold text-sage-deep">{section.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-cacao-soft">{section.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
