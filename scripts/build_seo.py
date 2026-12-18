#!/usr/bin/env python3
"""
Static SEO Generator for НУР ПАЗАР (https://nurpazar.com)
Generates:
  - Updated SEO head, JSON-LD, pre-rendered catalog HTML, FAQ section, and footer links in index.html
  - Category SEO landing pages: /musk-parfumi/ and /kilimi-sejdade/
  - Individual Product SEO pages: /produkt/<slug>/ for all catalog products
  - Rich XML sitemap with Google Image Sitemap extensions (sitemap.xml)
  - SEO-clean robots.txt and branded noindex 404.html

Run: python3 scripts/build_seo.py
"""

from __future__ import annotations

import datetime
import html
import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
CONFIG = json.loads((ROOT / "seo-config.json").read_text(encoding="utf-8"))

SITE_URL = CONFIG["siteUrl"].rstrip("/")
SITE_NAME = CONFIG["siteName"]
GOOGLE_VERIFICATION = (CONFIG.get("googleSiteVerification") or "").strip()
BING_VERIFICATION = (CONFIG.get("bingSiteVerification") or "").strip()
CSS_V = CONFIG.get("cssVersion", "14")
APP_V = CONFIG.get("appJsVersion", "15")
CLOUD_V = CONFIG.get("cloudSyncVersion", "19")
TODAY = datetime.date.today().isoformat()
BGN_PER_EUR = 1.95583

# Single source of truth for SEO metadata matching DEFAULT_PRODUCTS in app.js
PRODUCTS: list[dict[str, Any]] = [
    {
        "id": "al-rehab-choco-musk",
        "slug": "al-rehab-choco-musk",
        "sku": "NUR-AR-CHOCO-6ML",
        "type": "perfume",
        "brand": "Al-Rehab",
        "name": "Al-Rehab Choco Musk (Шоко Муск)",
        "shortName": "Al-Rehab Choco Musk",
        "bgName": "Шоко Муск",
        "subtitle": "6 ml рол-он шишенце • 0% Алкохол",
        "badge": "0% Алкохол • 6 ml Рол-он",
        "oldPriceEur": 10.0,
        "priceEur": 9.0,
        "image": "images/choco-musk.jpg?v=3",
        "imageClean": "images/choco-musk.jpg",
        "shortNotes": "Млечен шоколад, бурбонска ванилия, канела и мек бял мускус",
        "description": (
            "Оригинален концентриран муск парфюм за мазане Al-Rehab Choco Musk в стъклено рол-он шишенце 6 ml "
            "със сребриста капачка и оригинална кутийка. Топъл, сладък и много траен аромат на млечен шоколад, "
            "ванилия и чист мускус без капка спирт."
        ),
        "seoTitle": "Al-Rehab Choco Musk 6 ml — Шоко Муск Парфюм (9 €) | Нур Пазар",
        "seoDescription": (
            "Оригинален Al-Rehab Choco Musk 6 ml рол-он (0% алкохол) за 9 € (17.60 лв.). "
            "Шоколад, ванилия и мускус. −2 € за всеки следващ. Еконт/Спиди с преглед."
        ),
        "extendedCopy": (
            "Al-Rehab Choco Musk е един от най-търсените арабски гурме парфюми за мазане в света. "
            "Концентрираното парфюмно масло без алкохол се нанася лесно с рол-он апликатор върху китките, шията или зад ушите "
            "и развива топъл, уютен шлейф от разтопен млечен шоколад, бурбонска ванилия, щипка канела и нежен бял мускус. "
            "Подходящ е за целогодишно носене и за любителите на сладките, трайни ориенталски аромати — само няколко капки са достатъчни за часове ухание."
        ),
        "specs": {
            "format": "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
            "composition": "100% концентрирано парфюмно масло (Free from Alcohol / 0% алкохол)",
            "scent": "Ванилия, млечен шоколад, канела, бял мускус, топъл кехлибар",
            "audience": "Унисекс (подходящ за жени и мъже)",
            "origin": "Al-Rehab Crown Perfumes (оригинална фабрична опаковка)",
        },
        "faq": [
            (
                "Оригинален ли е Al-Rehab Choco Musk 6 ml в Нур Пазар?",
                "Да, предлагаме само фабрично запечатани оригинални шишенца Al-Rehab Crown Perfumes 6 ml рол-он с оригинална триъгълна кутийка и 0% алкохол."
            ),
            (
                "Колко траен е рол-он мускът Шоко Муск?",
                "Тъй като представлява концентрирано парфюмно масло без спирт, ароматът остава близо до кожата и дрехите между 6 и 12 часа, като се активира от телесната топлина."
            ),
            (
                "Каква е цената при поръчка на 2 или повече муска?",
                "Един муск Al-Rehab Choco Musk е намален от 10.00 € на 9.00 €. При добавяне на всеки следващ продукт в количката системата автоматично приспада още −2.00 € — например 2 муска излизат 16.00 €, а 3 муска само 23.00 €."
            ),
        ],
    },
    {
        "id": "al-rehab-musk-al-madinah",
        "slug": "al-rehab-musk-al-madinah",
        "sku": "NUR-AR-MADINAH-6ML",
        "type": "perfume",
        "brand": "Al-Rehab",
        "name": "Al-Rehab Musk Al Madinah (Муск Ал Медина)",
        "shortName": "Al-Rehab Musk Al Madinah",
        "bgName": "Муск Ал Медина",
        "subtitle": "6 ml рол-он шишенце • 0% Алкохол",
        "badge": "0% Алкохол • 6 ml Рол-он",
        "oldPriceEur": 10.0,
        "priceEur": 9.0,
        "image": "images/musk-al-madinah.jpg?v=3",
        "imageClean": "images/musk-al-madinah.jpg",
        "shortNotes": "Чист медински мускус, благородно сандалово дърво и лека свежест",
        "description": (
            "Класически безалкохолен муск за мазане Al-Rehab Musk Al Madinah в 6 ml стъклено рол-он шишенце "
            "със сребриста капачка. Автентичен чист мускус и меко сандалово дърво с дълготраен ефект."
        ),
        "seoTitle": "Al-Rehab Musk Al Madinah 6 ml — Муск Ал Медина (9 €) | Нур Пазар",
        "seoDescription": (
            "Оригинален Al-Rehab Musk Al Madinah 6 ml рол-он (0% алкохол) — 9 € (17.60 лв.). "
            "Медински мускус и сандалово дърво. −2 € за следващ. Еконт и Спиди."
        ),
        "extendedCopy": (
            "Al-Rehab Musk Al Madinah (Муск Ал Медина) е класически ориенталски муск с изключително чист, спокоен и благороден характер. "
            "Балансираната композиция от медински бял мускус, меко сандалово дърво и лека свежест го прави любим избор за ежедневието, "
            "молитва, петъчен ден (Джума) и подарък за близък човек. Концентрираната формула без алкохол е нежна към кожата и много икономична."
        ),
        "specs": {
            "format": "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
            "composition": "100% концентрирано безалкохолно парфюмно масло (0% алкохол)",
            "scent": "Медински бял мускус, благородно сандалово дърво, ориенталска чистота",
            "audience": "Унисекс (класически избор за мъже и жени)",
            "origin": "Al-Rehab Crown Perfumes (оригинална фабрична опаковка)",
        },
        "faq": [
            (
                "Подходящ ли е Musk Al Madinah за ежедневна употреба и молитва?",
                "Да, Al-Rehab Musk Al Madinah е 100% безалкохолно парфюмно масло с чист, ненатрапчив и благороден аромат на медински мускус и сандалово дърво."
            ),
            (
                "Колко време стига едно шишенце от 6 ml рол-он?",
                "Тъй като маслото е силно концентрирано и не се разпръсква със спирт, при ежедневна употреба едно 6 ml шишенце обикновено стига за 1 до 3 месеца."
            ),
            (
                "Мога ли да комбинирам Musk Al Madinah с килим сеждаде за отстъпка?",
                "Да! При комбиниране на муск (9 €) и кадифен килим сеждаде (14 €) в количката получавате автоматично още −2.00 € отстъпка — общо 21.00 € вместо 23.00 €."
            ),
        ],
    },
    {
        "id": "al-rehab-white-musk",
        "slug": "al-rehab-white-musk",
        "sku": "NUR-AR-WHITEMUSK-6ML",
        "type": "perfume",
        "brand": "Al-Rehab",
        "name": "Al-Rehab White Musk (Бял Муск)",
        "shortName": "Al-Rehab White Musk",
        "bgName": "Бял Муск",
        "subtitle": "6 ml рол-он шишенце • 0% Алкохол",
        "badge": "0% Алкохол • 6 ml Рол-он",
        "oldPriceEur": 10.0,
        "priceEur": 9.0,
        "image": "images/white-musk.jpg?v=3",
        "imageClean": "images/white-musk.jpg",
        "shortNotes": "Кристално чист бял мускус, памучна свежест, мека пудра и деликатни бели цветя",
        "description": (
            "Емблематичен чист бял муск за мазане Al-Rehab White Musk (مسك أبيض) в 6 ml стъклено рол-он шишенце "
            "със сребриста капачка и оригинална кутийка. Изключително свеж, мек и ефирен аромат на чистота, "
            "памук и фин бял мускус без капка алкохол."
        ),
        "seoTitle": "Al-Rehab White Musk 6 ml — Бял Муск за Мазане (9 €) | Нур Пазар",
        "seoDescription": (
            "Оригинален Al-Rehab White Musk 6 ml (Бял Муск рол-он, 0% алкохол) за 9 € (17.60 лв.). "
            "Свеж бял мускус, памук и пудра. −2 € за всеки следващ. Еконт."
        ),
        "extendedCopy": (
            "Al-Rehab White Musk (Бял Муск) е символът на безупречната чистота и ефирната елегантност сред арабските парфюмни масла. "
            "Ухае на свежо изпран памук, деликатна бяла пудра, меки бели цветя и кристално чист мускус. "
            "Той не натоварва сетивата, прилепва като втора кожа и е идеален както самостоятелно, така и като основа за наслагване под други парфюми."
        ),
        "specs": {
            "format": "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
            "composition": "100% концентрирано парфюмно масло (Free from Alcohol / 0% алкохол)",
            "scent": "Чист бял мускус, свеж памук, мека пудра и нежни бели цветя",
            "audience": "Унисекс (идеален за жени и мъже, които обичат чисти аромати)",
            "origin": "Al-Rehab Crown Perfumes (оригинална фабрична опаковка)",
        },
        "faq": [
            (
                "На какво ухае Al-Rehab White Musk?",
                "White Musk има изключително чист, нежен и ефирен аромат на бял мускус, свеж памук, мека пудра и деликатни бели цветя — без остри спиртни нотки."
            ),
            (
                "Дали Бял Муск е подходящ за чувствителна кожа?",
                "Формулата е 0% алкохол (Free from Alcohol), което я прави значително по-мека от стандартните спиртни парфюми. При много чувствителна кожа препоръчваме тест върху малък участък."
            ),
            (
                "Как се доставя Al-Rehab White Musk в България?",
                "Изпращаме до всеки офис на Еконт, Спиди или личен адрес в България с включена опция Преглед и наложен платеж."
            ),
        ],
    },
    {
        "id": "al-rehab-zahrat-hawaii",
        "slug": "al-rehab-zahrat-hawaii",
        "sku": "NUR-AR-ZAHRAT-6ML",
        "type": "perfume",
        "brand": "Al-Rehab",
        "name": "Al-Rehab Zahrat Hawaii (Захрат Хавай)",
        "shortName": "Al-Rehab Zahrat Hawaii",
        "bgName": "Захрат Хавай",
        "subtitle": "6 ml рол-он шишенце • 0% Алкохол",
        "badge": "0% Алкохол • 6 ml Рол-он",
        "oldPriceEur": 10.0,
        "priceEur": 9.0,
        "image": "images/zahrat-hawaii.jpg?v=3",
        "imageClean": "images/zahrat-hawaii.jpg",
        "shortNotes": "Тропически кокос, сочен ананас, екзотични цветя и карамел",
        "description": (
            "Слънчев и екзотичен концентриран рол-он парфюм за мазане Al-Rehab Zahrat Hawaii "
            "(6 ml стъклено шишенце със сребриста капачка). Свежо съчетание от кокос, ананас, "
            "цитруси и мек сладък мускус без алкохол."
        ),
        "seoTitle": "Al-Rehab Zahrat Hawaii 6 ml — Захрат Хавай (9 €) | Нур Пазар",
        "seoDescription": (
            "Оригинален Al-Rehab Zahrat Hawaii 6 ml рол-он (0% алкохол) за 9 € (17.60 лв.). "
            "Кокос, ананас, цветя и карамел. −2 € за всеки следващ. Еконт и Спиди."
        ),
        "extendedCopy": (
            "Al-Rehab Zahrat Hawaii носи усещането за топло тропическо лято във всяка капка. "
            "Сочният ананас, кремообразният кокос, екзотичните цветя и леката карамелена сладост се преплитат "
            "върху мека безалкохолна мускусна основа. Изключително жизнерадостен, свежо-сладък аромат, който веднага привлича комплименти."
        ),
        "specs": {
            "format": "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
            "composition": "100% концентрирано парфюмно масло (0% алкохол)",
            "scent": "Тропически кокос, сочен ананас, екзотични цветя, карамел и сладък мускус",
            "audience": "Унисекс / дамски плодово-екзотичен профил",
            "origin": "Al-Rehab Crown Perfumes (оригинална фабрична опаковка)",
        },
        "faq": [
            (
                "Много ли е сладък Al-Rehab Zahrat Hawaii?",
                "Ароматът е балансирано тропически — съчетава свежестта на сочен ананас и цитруси с мека сладост на кокос, цветя и карамел."
            ),
            (
                "Съдържа ли алкохол парфюмното масло Захрат Хавай?",
                "Не, всички рол-он парфюми Al-Rehab 6 ml в Нур Пазар са 100% безалкохолни (Free from Alcohol)."
            ),
        ],
    },
    {
        "id": "al-rehab-diala",
        "slug": "al-rehab-diala",
        "sku": "NUR-AR-DIALA-6ML",
        "type": "perfume",
        "brand": "Al-Rehab",
        "name": "Al-Rehab Diala (Диала)",
        "shortName": "Al-Rehab Diala",
        "bgName": "Диала",
        "subtitle": "6 ml рол-он шишенце • 0% Алкохол",
        "badge": "0% Алкохол • 6 ml Рол-он",
        "oldPriceEur": 10.0,
        "priceEur": 9.0,
        "image": "images/diala.jpg?v=3",
        "imageClean": "images/diala.jpg",
        "shortNotes": "Нежни цветни листенца, пудрена ванилия и копринен розов мускус",
        "description": (
            "Ефирен и нежен безалкохолен муск парфюм за мазане Al-Rehab Diala в 6 ml стъклено рол-он шишенце "
            "със сребриста капачка. Фин букет от бели цветя, мека ванилия и пудрен мускус."
        ),
        "seoTitle": "Al-Rehab Diala 6 ml — Диала Муск за Мазане (9 €) | Нур Пазар",
        "seoDescription": (
            "Оригинален Al-Rehab Diala 6 ml рол-он парфюм (0% алкохол) за 9 € (17.60 лв.). "
            "Бели цветя, ванилия и розов мускус. −2 € за следващ продукт. Еконт."
        ),
        "extendedCopy": (
            "Al-Rehab Diala (Диала) е изтънчен, женствен и ефирен арабски парфюм за мазане. "
            "Отваря се с нежни цветни листенца и леки плодови акценти, преливащи в пудрена ванилия и копринен розов мускус. "
            "Перфектен за дами, които търсят мек, романтичен и дълготраен аромат без алкохол в компактно шишенце за дамска чанта."
        ),
        "specs": {
            "format": "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
            "composition": "100% концентрирано парфюмно масло (0% алкохол)",
            "scent": "Бели цветя, пудрена ванилия, леки плодови нотки и розов мускус",
            "audience": "Дамски / нежен цветен мускус",
            "origin": "Al-Rehab Crown Perfumes (оригинална фабрична опаковка)",
        },
        "faq": [
            (
                "За какви поводи е подходящ Al-Rehab Diala?",
                "Diala е универсален нежен цветен муск — стои прекрасно както през деня и в офиса, така и за вечерни поводи и подарък."
            ),
            (
                "Мога ли да комбинирам Diala с White Musk или Choco Musk?",
                "Да! Всеки втори, трети и следващ продукт в количката автоматично получава допълнителна отстъпка −2.00 €."
            ),
        ],
    },
    {
        "id": "al-rehab-strovolos",
        "slug": "al-rehab-strovolos",
        "sku": "NUR-AR-STROVOLOS-6ML",
        "type": "perfume",
        "brand": "Al-Rehab",
        "name": "Al-Rehab Strovolos (Струволос)",
        "shortName": "Al-Rehab Strovolos",
        "bgName": "Струволос",
        "subtitle": "6 ml рол-он шишенце • 0% Алкохол",
        "badge": "0% Алкохол • 6 ml Рол-он",
        "oldPriceEur": 10.0,
        "priceEur": 9.0,
        "image": "images/strovolos.jpg?v=3",
        "imageClean": "images/strovolos.jpg",
        "shortNotes": "Свежи цитруси, ароматна лавандула, кедрово дърво и чист мускус",
        "description": (
            "Стилен и свеж безалкохолен рол-он парфюм за мазане Al-Rehab Strovolos "
            "(6 ml стъклено шишенце със сребриста капачка). Чист мъжки и унисекс характер "
            "със зелени цитрусови акорди, кедър и дълготраен мускус."
        ),
        "seoTitle": "Al-Rehab Strovolos 6 ml — Свеж Муск Парфюм (9 €) | Нур Пазар",
        "seoDescription": (
            "Оригинален Al-Rehab Strovolos 6 ml рол-он (0% алкохол) за 9 € (17.60 лв.). "
            "Цитруси, лавандула, кедър и мускус. −2 € за следващ продукт. Еконт и Спиди."
        ),
        "extendedCopy": (
            "Al-Rehab Strovolos впечатлява с модерна, енергична и подредена свежест. "
            "Съчетанието от искрящи цитруси, ароматна лавандула, благородно кедрово дърво, ветивер и чист мускус "
            "го прави отличен избор за динамичното ежедневие на мъже и почитатели на свежите дървесно-цитрусови аромати без спирт."
        ),
        "specs": {
            "format": "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
            "composition": "100% концентрирано парфюмно масло (0% алкохол)",
            "scent": "Свежи цитруси, лавандула, кедрово дърво, ветивер и чист мускус",
            "audience": "Мъжки / свеж унисекс профил",
            "origin": "Al-Rehab Crown Perfumes (оригинална фабрична опаковка)",
        },
        "faq": [
            (
                "Мъжки ли е ароматът Al-Rehab Strovolos?",
                "Strovolos има свеж мъжки и унисекс характер с цитрусови, билково-лавандулови и кедрови нотки върху чист мускус."
            ),
            (
                "Как се нанася правилно рол-он мускът?",
                "Нанесете леко с рол-он топчето върху пулсовите точки — вътрешната страна на китките, шията или зад ушите, без да търкате агресивно."
            ),
        ],
    },
    {
        "id": "al-rehab-diwan",
        "slug": "al-rehab-diwan",
        "sku": "NUR-AR-DIWAN-6ML",
        "type": "perfume",
        "brand": "Al-Rehab",
        "name": "Al-Rehab Diwan (Диван)",
        "shortName": "Al-Rehab Diwan",
        "bgName": "Диван",
        "subtitle": "6 ml рол-он шишенце • 0% Алкохол",
        "badge": "0% Алкохол • 6 ml Рол-он",
        "oldPriceEur": 10.0,
        "priceEur": 9.0,
        "image": "images/diwan.jpg?v=3",
        "imageClean": "images/diwan.jpg",
        "shortNotes": "Топъл ориенталски мускус, фини подправки, кехлибар и дървесни нотки",
        "description": (
            "Богат ориенталски муск за мазане Al-Rehab Diwan в 6 ml стъклено рол-он шишенце със сребриста капачка. "
            "Топъл, плътен и благороден аромат с нотки на кехлибар, ориенталски подправки и мека мускусна основа."
        ),
        "seoTitle": "Al-Rehab Diwan 6 ml — Ориенталски Муск (9 €) | Нур Пазар",
        "seoDescription": (
            "Оригинален Al-Rehab Diwan 6 ml рол-он (0% алкохол) за 9 € (17.60 лв.). "
            "Ориенталски мускус, кехлибар и подправки. −2 € за следващ. Еконт и Спиди."
        ),
        "extendedCopy": (
            "Al-Rehab Diwan (Диван) въплъщава класическия разкош на ориенталската парфюмерия. "
            "Богат, топъл и изразителен аромат, в който кехлибарът, благородните дървесни нотки и фините източни подправки "
            "се сливат с мека мускусна база. Изключително трайно масло без алкохол, подходящо за хладни вечери, специални поводи и ценители на плътните арабски ухания."
        ),
        "specs": {
            "format": "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
            "composition": "100% концентрирано парфюмно масло (0% алкохол)",
            "scent": "Ориенталски мускус, топъл кехлибар, фини подправки и благородни дървесини",
            "audience": "Унисекс / богат ориенталски характер",
            "origin": "Al-Rehab Crown Perfumes (оригинална фабрична опаковка)",
        },
        "faq": [
            (
                "Какъв тип аромат е Al-Rehab Diwan?",
                "Diwan е топъл, плътен и благороден ориенталски аромат с кехлибар, фини подправки, дървесни акорди и мускус."
            ),
            (
                "Мога ли да платя при получаване с преглед?",
                "Да, всички поръчки от Нур Пазар се изпращат с наложен платеж и опция Преглед чрез Еконт или Спиди."
            ),
        ],
    },
    {
        "id": "al-rehab-blue",
        "slug": "al-rehab-blue",
        "sku": "NUR-AR-BLUE-6ML",
        "type": "perfume",
        "brand": "Al-Rehab",
        "name": "Al-Rehab Blue (Блу Ал-Рехаб)",
        "shortName": "Al-Rehab Blue",
        "bgName": "Блу Ал-Рехаб",
        "subtitle": "6 ml рол-он шишенце • 0% Алкохол",
        "badge": "0% Алкохол • 6 ml Рол-он",
        "oldPriceEur": 10.0,
        "priceEur": 9.0,
        "image": "images/al-rehab-blue.jpg?v=3",
        "imageClean": "images/al-rehab-blue.jpg",
        "shortNotes": "Хладна морска свежест, бергамот, амбър и чист мъжки мускус",
        "description": (
            "Освежаващ концентриран парфюм за мазане Al-Rehab Blue в 6 ml стъклено рол-он шишенце със сребриста капачка. "
            "Съчетава прохладни цитрусово-морски нотки с чист мускус за ежедневно носене."
        ),
        "seoTitle": "Al-Rehab Blue 6 ml — Свеж Морски Муск (9 €) | Нур Пазар",
        "seoDescription": (
            "Оригинален Al-Rehab Blue 6 ml рол-он (0% алкохол) за 9 € (17.60 лв.). "
            "Морска свежест, бергамот и чист мъжки мускус. −2 € за следващ. Еконт."
        ),
        "extendedCopy": (
            "Al-Rehab Blue е хладен, чист и освежаващ безалкохолен парфюм за мазане с акватичен характер. "
            "Отваря се с искрящ бергамот и морски бриз, балансирани от дървесен амбър и чист мускус. "
            "Перфектен за топло време, след спорт, в офиса и за всеки, който предпочита леките, модерни и свежи мъжки аромати в практичен 6 ml рол-он."
        ),
        "specs": {
            "format": "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
            "composition": "100% концентрирано парфюмно масло (0% алкохол)",
            "scent": "Бергамот, хладен морски бриз, дървесен амбър и чист мъжки мускус",
            "audience": "Мъжки / свеж акватичен профил",
            "origin": "Al-Rehab Crown Perfumes (оригинална фабрична опаковка)",
        },
        "faq": [
            (
                "Подходящ ли е Al-Rehab Blue за лятото и ежедневието?",
                "Да, прохладните нотки на бергамот, морски бриз и чист мускус го правят един от най-освежаващите ежедневни рол-он парфюми на Al-Rehab."
            ),
            (
                "Колко струва комплект от 2 или 3 парфюма Al-Rehab?",
                "1 брой е 9.00 €, 2 броя са 16.00 € (спестявате −2 €), а 3 броя са 23.00 € (спестявате −4 € допълнително в количката)."
            ),
        ],
    },
    {
        "id": "rug-cream-copper-gold",
        "slug": "kadifen-kilim-sejdade",
        "sku": "NUR-RUG-SEJDADE-70X110",
        "type": "rug",
        "brand": "Нур Пазар",
        "name": "Кадифен Килим (Сеждаде) с Противоплъзгаща Основа",
        "shortName": "Кадифен Килим (Сеждаде)",
        "bgName": "Кадифен Килим Сеждаде",
        "subtitle": "Мек микроплюш / кадифе + противоплъзгащ гръб • ~ 70 × 110 см",
        "badge": "Наличен • Противоплъзгащ гръб",
        "oldPriceEur": 15.0,
        "priceEur": 14.0,
        "image": "images/rug-real-main.jpg?v=3",
        "imageClean": "images/rug-real-main.jpg",
        "gallery": [
            ("images/rug-real-main.jpg?v=3", "images/rug-real-main.jpg", "Кадифен килим сеждаде 70×110 см — цял вид"),
            ("images/rug-real-detail.jpg?v=3", "images/rug-real-detail.jpg", "Детайл на мекия микроплюш, овърлог канта и златистите ресни"),
            ("images/rug-real-backing.jpg?v=3", "images/rug-real-backing.jpg", "Тъмна противоплъзгаща основа със силиконови точки против пързаляне"),
        ],
        "shortNotes": "Мек кремав микроплюш / кадифе, противоплъзгаща основа с точки, обшит кант и златисти ресни",
        "description": (
            "Мек и комфортен килим (сеждаде) в светъл кремав цвят с медно-кафява двойна арка (михраб) и релефен бордюр. "
            "Лицевата част е от нежен късокосмест микроплюш / кадифе, а долната страна е със специална тъмна "
            "противоплъзгаща основа със силиконови точки, която не позволява хлъзгане върху плочки, паркет и ламинат. "
            "Завършен със здрав сив овърлог кант и пришити златисто-жълти ресни."
        ),
        "seoTitle": "Кадифен Килим Сеждаде 70×110 см (14 €) | Нур Пазар",
        "seoDescription": (
            "Мек кадифен килим сеждаде (70×110 см) с противоплъзгащ гръб и златни ресни — 14 € (27.38 лв.). "
            "−2 € при комбиниране с муск. Еконт/Спиди с преглед."
        ),
        "extendedCopy": (
            "Търсите меко, стабилно и красиво молитвено килимче (сеждаде), което не се хлъзга по ламинат, паркет или гранитогрес? "
            "Нашият кремав кадифен килим съчетава деликатен късокосмест микроплюш отгоре с плътна противоплъзгаща основа със силиконови точки отдолу. "
            "Класическият дизайн с двойна арка (михраб) в медно-кафяви тонове, здравият овърлог шев по ръбовете и пришитите златисти ресни го правят "
            "прекрасен избор за дома, за подарък за Рамазан и Байрам, както и за ежедневно удобство при молитва (намаз)."
        ),
        "specs": {
            "topMaterial": "100% мек микроплюш / полиестерно кадифе (нежно на допир, лесно за почистване)",
            "backingMaterial": "Противоплъзгащ текстилен гръб със силиконови точки против пързаляне",
            "edges": "Здрав сив овърлог шев по ръбовете + гъсти златисто-жълти ресни",
            "format": "Стандартен размер ~ 70 × 110 см",
            "color": "Светло кремаво с медно-кафява орнаментика (михраб), сив кант и златни ресни",
        },
        "faq": [
            (
                "Хлъзга ли се килимът (сеждаде) върху ламинат или плочки?",
                "Не — долната страна е изработена със специална противоплъзгаща текстилна основа със силиконови точки, която стои стабилно върху паркет, ламинат и плочки."
            ),
            (
                "Какви са точните размери и поддръжката на килимчето?",
                "Килимът е със стандартен удобен размер около 70 × 110 см. Лицевият микроплюш се почиства лесно с прахосмукачка, влажна кърпа или деликатно пране на 30°C без сушилня."
            ),
            (
                "Има ли отстъпка при поръчка на 2 килима или килим + муск парфюм?",
                "Да! Всеки килим е намален от 15.00 € на 14.00 €, а за всеки следващ добавен продукт в количката получавате автоматично още −2.00 € отстъпка (напр. 2 килима = 26.00 €, килим + муск = 21.00 €)."
            ),
        ],
    },
]

HOME_FAQ: list[tuple[str, str]] = [
    (
        "Оригинални ли са арабските муск парфюми Al-Rehab 6 ml?",
        "Да, всички муск парфюми за мазане в Нур Пазар са оригинални Al-Rehab Crown Perfumes (6 ml стъклено рол-он шишенце в оригинална триъгълна кутийка) с 0% алкохол — Choco Musk, Musk Al Madinah, White Musk, Zahrat Hawaii, Diala, Strovolos, Diwan и Blue."
    ),
    (
        "Как работи промоцията −1 € на продукт и −2 € за всеки следващ в количката?",
        "Всеки муск парфюм е намален от 10.00 € на 9.00 € (17.60 лв.), а кадифеният килим (сеждаде) от 15.00 € на 14.00 € (27.38 лв.). При добавяне на 2-ри, 3-ти и всеки следващ продукт в количката системата автоматично приспада още −2.00 € отстъпка на брой (напр. 2 муска = 16.00 €, 3 муска = 23.00 €, килим + муск = 21.00 €)."
    ),
    (
        "Как става доставката и плащането в България?",
        "Изпращаме поръчки до всички населени места в България с куриери Еконт и Спиди (до офис или личен адрес) с наложен платеж и включена опция Преглед преди плащане. Доставката е за сметка на купувача по тарифата на избрания куриер."
    ),
    (
        "Съдържат ли алкохол рол-он муск парфюмите за мазане?",
        "Не — всички 6 ml рол-он масла Al-Rehab са 100% безалкохолни (Free from Alcohol). Благодарение на високата концентрация на парфюмно масло, няколко нанасяния върху китките и шията осигуряват дълготрайно ухание през целия ден."
    ),
    (
        "Какъв е размерът и материалът на кадифения килим (сеждаде)?",
        "Молитвеният килим (сеждаде) е със стандартен размер около 70 × 110 см. Отгоре е от мек кремав микроплюш / кадифе с класическа арка (михраб) и златисти ресни, а отдолу има противоплъзгащ гръб със силиконови точки против пързаляне."
    ),
    (
        "Мога ли да поръчам без регистрация и банкова карта?",
        "Да! Поръчката отнема под 30 секунди — добавяте желаните артикули в количката, въвеждате име, телефон, град и офис на Еконт/Спиди (или адрес) и плащате с наложен платеж чак след преглед на пратката."
    ),
]


def e(val: Any) -> str:
    return html.escape(str(val), quote=True)


def eur_str(val: float) -> str:
    return f"{val:.2f}"


def bgn_str(val: float) -> str:
    return f"{val * BGN_PER_EUR:.2f}"


def verification_meta_tags() -> str:
    lines = []
    if GOOGLE_VERIFICATION:
        lines.append(f'  <meta name="google-site-verification" content="{e(GOOGLE_VERIFICATION)}" />')
    if BING_VERIFICATION:
        lines.append(f'  <meta name="msvalidate.01" content="{e(BING_VERIFICATION)}" />')
    return ("\n".join(lines) + "\n") if lines else ""


def favicon_links(prefix: str = "") -> str:
    # prefix is "" for root, "../" for 1-level deep, "../../" for 2-level deep
    return (
        f'  <link rel="icon" href="{prefix}favicon.ico" sizes="any" />\n'
        f'  <link rel="icon" type="image/svg+xml" href="{prefix}images/favicon.svg" />\n'
        f'  <link rel="icon" type="image/png" sizes="48x48" href="{prefix}images/favicon-48.png" />\n'
        f'  <link rel="icon" type="image/png" sizes="96x96" href="{prefix}images/favicon-96.png" />\n'
        f'  <link rel="apple-touch-icon" sizes="180x180" href="{prefix}images/apple-touch-icon.png" />\n'
        f'  <link rel="manifest" href="{prefix}manifest.webmanifest" />'
    )


def build_return_policy_schema() -> dict[str, Any]:
    return {
        "@type": "MerchantReturnPolicy",
        "applicableCountry": "BG",
        "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
        "merchantReturnDays": 14,
        "returnMethod": "https://schema.org/ReturnByMail",
        "returnFees": "https://schema.org/ReturnFeesCustomerResponsibility",
    }


def build_shipping_details_schema() -> dict[str, Any]:
    return {
        "@type": "OfferShippingDetails",
        "shippingRate": {
            "@type": "MonetaryAmount",
            "value": "3.50",
            "currency": "EUR",
        },
        "shippingDestination": {
            "@type": "DefinedRegion",
            "addressCountry": "BG",
        },
        "deliveryTime": {
            "@type": "ShippingDeliveryTime",
            "handlingTime": {
                "@type": "QuantitativeValue",
                "minValue": 0,
                "maxValue": 1,
                "unitCode": "DAY",
            },
            "transitTime": {
                "@type": "QuantitativeValue",
                "minValue": 1,
                "maxValue": 2,
                "unitCode": "DAY",
            },
        },
    }


def build_store_schema() -> dict[str, Any]:
    return {
        "@type": "OnlineStore",
        "@id": f"{SITE_URL}/#store",
        "name": "НУР ПАЗАР — Арабски Муск Парфюми & Килими",
        "alternateName": ["Нур Пазар", "Nur Pazar", "NurPazar"],
        "url": f"{SITE_URL}/",
        "logo": {
            "@type": "ImageObject",
            "url": f"{SITE_URL}/images/icon-512.png",
            "width": 512,
            "height": 512,
        },
        "image": f"{SITE_URL}/images/hero-musk-collection.jpg",
        "description": (
            "Онлайн магазин в България за оригинални безалкохолни арабски муск парфюми за мазане "
            "Al-Rehab Crown Perfumes (6 ml рол-он — 9 €) и меки кадифени килими сеждаде (14 €) "
            "с −2 € отстъпка за всеки следващ продукт и доставка с Еконт и Спиди с Преглед."
        ),
        "priceRange": "9 € - 14 €",
        "currenciesAccepted": "EUR, BGN",
        "paymentAccepted": "Наложен платеж с Преглед",
        "areaServed": {
            "@type": "Country",
            "name": "Bulgaria",
        },
        "hasMerchantReturnPolicy": build_return_policy_schema(),
    }


def build_product_offer_schema(p: dict[str, Any]) -> dict[str, Any]:
    canonical = f"{SITE_URL}/produkt/{p['slug']}/"
    return {
        "@type": "Offer",
        "url": canonical,
        "priceCurrency": "EUR",
        "price": eur_str(p["priceEur"]),
        "priceValidUntil": "2027-12-31",
        "availability": "https://schema.org/InStock",
        "itemCondition": "https://schema.org/NewCondition",
        "seller": {"@id": f"{SITE_URL}/#store"},
        "priceSpecification": [
            {
                "@type": "UnitPriceSpecification",
                "price": eur_str(p["priceEur"]),
                "priceCurrency": "EUR",
            },
            {
                "@type": "UnitPriceSpecification",
                "priceType": "https://schema.org/StrikethroughPrice",
                "price": eur_str(p["oldPriceEur"]),
                "priceCurrency": "EUR",
            },
        ],
        "shippingDetails": build_shipping_details_schema(),
        "hasMerchantReturnPolicy": build_return_policy_schema(),
    }


def build_product_schema(p: dict[str, Any], include_context: bool = False) -> dict[str, Any]:
    images = [f"{SITE_URL}/{p['imageClean']}"]
    if p.get("gallery"):
        images = [f"{SITE_URL}/{g[1]}" for g in p["gallery"]]
    obj: dict[str, Any] = {
        "@type": "Product",
        "@id": f"{SITE_URL}/produkt/{p['slug']}/#product",
        "name": p["name"],
        "description": p["description"],
        "sku": p["sku"],
        "image": images,
        "category": "Арабски муск парфюми за мазане" if p["type"] == "perfume" else "Молитвени килими и сеждаде",
        "brand": {
            "@type": "Brand",
            "name": p["brand"],
        },
        "offers": build_product_offer_schema(p),
    }
    if include_context:
        obj["@context"] = "https://schema.org"
    return obj


def build_faq_schema(faq_pairs: list[tuple[str, str]]) -> dict[str, Any]:
    return {
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": a,
                },
            }
            for q, a in faq_pairs
        ],
    }


def build_breadcrumb_schema(items: list[tuple[str, str]]) -> dict[str, Any]:
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": idx,
                "name": label,
                "item": url,
            }
            for idx, (label, url) in enumerate(items, start=1)
        ],
    }


def render_static_product_card(p: dict[str, Any], prefix: str = "") -> str:
    seo_href = f"{prefix}produkt/{p['slug']}/"
    badge_class = "alcohol-free" if p["type"] == "perfume" else "rug-badge"
    diff = int(round(p["oldPriceEur"] - p["priceEur"]))
    img_src = f"{prefix}{p['image']}"
    return f"""            <article class="product-card" data-product-card="{e(p['id'])}">
              <div class="product-media" data-action="quickview" data-id="{e(p['id'])}">
                <div class="product-badges">
                  <span class="product-tag {badge_class}">{e(p['badge'])}</span>
                  <span class="product-tag promo-discount-tag">−{diff}.00 € Промо</span>
                </div>
                <button type="button" class="fav-toggle-btn" data-action="toggle-fav" data-id="{e(p['id'])}" aria-label="Добави в любими">♡</button>
                <img src="{e(img_src)}" alt="{e(p['name'])} — оригинален безалкохолен муск парфюм 6 ml" width="864" height="1152" loading="lazy" decoding="async" />
                <button type="button" class="quickview-overlay-btn" data-action="quickview" data-id="{e(p['id'])}">Виж описание &amp; детайли</button>
              </div>
              <div class="product-body">
                <div class="product-meta-top"><span>{e(p['subtitle'])}</span></div>
                <h3 class="product-name"><a class="product-name-link" href="{e(seo_href)}">{e(p['name'])}</a></h3>
                <p class="product-notes-line">{e(p['shortNotes'])}</p>
                <a class="product-page-micro-link" href="{e(seo_href)}">Пълна страница на продукта →</a>
                <div class="product-footer">
                  <div class="price-block">
                    <div class="price-main-group">
                      <span class="price-old-strike">{eur_str(p['oldPriceEur'])} €</span>
                      <span class="price-eur-main">{eur_str(p['priceEur'])} €</span>
                    </div>
                    <span class="price-bgn-sub">{bgn_str(p['priceEur'])} лв.</span>
                  </div>
                  <div class="bundle-hint-note">+ още −2.00 € за всеки следващ в количката</div>
                  <div class="shipping-micro-note">+ доставка за сметка на купувача</div>
                  <div class="card-actions">
                    <button type="button" class="add-bag-btn" data-action="add-cart" data-id="{e(p['id'])}">Добави в количката</button>
                    <button type="button" class="quick-econt-btn" data-action="instant-econt" data-id="{e(p['id'])}" title="Бърза поръчка с Еконт / Спиди">Поръчай</button>
                  </div>
                </div>
              </div>
            </article>"""


def render_static_rug_showcase(rug: dict[str, Any], prefix: str = "") -> str:
    seo_href = f"{prefix}produkt/{rug['slug']}/"
    g0, g1, g2 = rug["gallery"]
    return f"""            <article class="featured-rug-showcase" data-product-card="{e(rug['id'])}">
              <div class="rug-gallery-trio">
                <div class="rug-gallery-frame main-frame" data-action="quickview" data-id="{e(rug['id'])}" data-img="{e(g0[0])}">
                  <img src="{e(prefix + g0[0])}" alt="{e(g0[2])}" width="864" height="1152" loading="lazy" decoding="async" />
                  <span class="rug-angle-caption">1. Цял вид в студио</span>
                </div>
                <div class="rug-gallery-stack">
                  <div class="rug-gallery-frame" data-action="quickview" data-id="{e(rug['id'])}" data-img="{e(g1[0])}">
                    <img src="{e(prefix + g1[0])}" alt="{e(g1[2])}" width="864" height="1152" loading="lazy" decoding="async" />
                    <span class="rug-angle-caption">2. Мек микроплюш &amp; ресни</span>
                  </div>
                  <div class="rug-gallery-frame" data-action="quickview" data-id="{e(rug['id'])}" data-img="{e(g2[0])}">
                    <img src="{e(prefix + g2[0])}" alt="{e(g2[2])}" width="864" height="1152" loading="lazy" decoding="async" />
                    <span class="rug-angle-caption">3. Противоплъзгащ гръб</span>
                  </div>
                </div>
              </div>
              <div class="rug-showcase-body">
                <span class="eyebrow-label" style="margin-bottom:4px;">{e(rug['badge'])}</span>
                <h3 class="rug-showcase-title"><a class="product-name-link" href="{e(seo_href)}">{e(rug['name'])}</a></h3>
                <p class="rug-showcase-desc">{e(rug['description'])}</p>
                <p style="margin:-8px 0 14px;"><a class="product-page-micro-link" href="{e(seo_href)}">Виж пълната страница на килима (сеждаде) →</a></p>
                <div class="specs-box" style="margin:0 0 16px;">
                  <div class="spec-row"><span class="spec-label">Лицев плат</span><span>{e(rug['specs']['topMaterial'])}</span></div>
                  <div class="spec-row"><span class="spec-label">Долен гръб</span><span>{e(rug['specs']['backingMaterial'])}</span></div>
                  <div class="spec-row"><span class="spec-label">Кант &amp; ресни</span><span>{e(rug['specs']['edges'])}</span></div>
                  <div class="spec-row"><span class="spec-label">Размер</span><span>{e(rug['specs']['format'])}</span></div>
                </div>
                <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                  <div>
                    <span style="font-size:17px;font-weight:600;color:var(--ink-muted);text-decoration:line-through;margin-right:8px;">{eur_str(rug['oldPriceEur'])} €</span>
                    <span style="font-size:26px;font-weight:800;color:var(--ink-primary);">{eur_str(rug['priceEur'])} €</span>
                    <span style="font-size:14px;font-weight:600;color:var(--ink-muted);margin-left:6px;">({bgn_str(rug['priceEur'])} лв.)</span>
                  </div>
                  <span style="font-size:12px;color:var(--ink-muted);font-weight:600;">+ доставка за сметка на купувача</span>
                </div>
                <div style="font-size:12.5px;font-weight:700;color:var(--olive-success);margin-top:4px;">
                  🎁 −1.00 € промо намаление + още −2.00 € отстъпка при комбиниране с друг продукт в количката!
                </div>
                <div class="rug-showcase-actions">
                  <button type="button" class="btn-primary" data-action="add-cart" data-id="{e(rug['id'])}">Добави в количката</button>
                  <button type="button" class="btn-secondary" data-action="instant-econt" data-id="{e(rug['id'])}">Поръчай с Еконт / Спиди</button>
                </div>
              </div>
            </article>"""


def render_faq_section(title: str, subtitle: str, faqs: list[tuple[str, str]], section_id: str = "faq-section") -> str:
    items_html = []
    for idx, (q, a) in enumerate(faqs):
        open_attr = " open" if idx < 2 else ""
        items_html.append(
            f"""          <details class="faq-item"{open_attr}>
            <summary class="faq-question">{e(q)}</summary>
            <p class="faq-answer">{e(a)}</p>
          </details>"""
        )
    return f"""    <!-- FAQ Section (Visible + FAQPage Structured Data) -->
    <section class="faq-section" id="{e(section_id)}" aria-labelledby="{e(section_id)}-title">
      <div class="container">
        <div class="faq-header">
          <span class="eyebrow-label">Често Задавани Въпроси</span>
          <h2 class="section-title" id="{e(section_id)}-title" style="margin-top:0;">{e(title)}</h2>
          <p class="section-subtitle">{e(subtitle)}</p>
        </div>
        <div class="faq-list">
{chr(10).join(items_html)}
        </div>
      </div>
    </section>"""


def render_shared_header(prefix: str, active: str = "") -> str:
    return f"""  <!-- Top Announcement Strip -->
  <div class="announcement-bar" id="top-announcement-bar" role="region" aria-label="Информация за магазина и промоцията">
    <div class="container announcement-inner">
      <div class="announcement-items">
        <span class="hide-xs">🎁 ПРОМО: −1 € на всеки продукт + още −2 € отстъпка за всеки следващ продукт в количката!</span>
        <span class="announcement-sep hide-md">•</span>
        <span class="hide-md">Еконт и Спиди с Преглед</span>
        <span class="show-xs-only">🎁 −1 € на всичко + −2 € за всеки следващ в количката</span>
      </div>
      <span class="announcement-price-note">Муск: 9 € • Килими: 14 €</span>
    </div>
  </div>

  <!-- Sticky Header -->
  <header class="site-header" id="site-header">
    <div class="container header-inner">
      <a href="{prefix}" class="brand-logo">
        <span class="brand-wordmark">Нур Пазар</span>
        <span class="brand-sub">Муск Парфюми &amp; Килими</span>
      </a>

      <nav class="primary-nav" aria-label="Основна навигация">
        <a href="{prefix}" class="nav-link">Начало</a>
        <a href="{prefix}musk-parfumi/" class="nav-link{' is-active' if active == 'musk' else ''}">Муск Парфюми (9 €)</a>
        <a href="{prefix}kilimi-sejdade/" class="nav-link{' is-active' if active == 'rugs' else ''}">Килими &amp; Сеждаде (14 €)</a>
        <a href="{prefix}#how-it-works" class="nav-link">Доставка &amp; Отстъпки</a>
      </nav>

      <div class="header-actions">
        <a href="{prefix}?checkout=1" class="icon-btn cart-trigger-btn" aria-label="Отвори количката и поръчай">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          <span class="cart-btn-label">Количка</span>
        </a>
      </div>
    </div>

    <nav class="mobile-quick-nav" aria-label="Бърза мобилна навигация">
      <div class="container mobile-quick-nav-inner">
        <a href="{prefix}musk-parfumi/" class="mobile-nav-pill">Муск Парфюми • 9 €</a>
        <a href="{prefix}kilimi-sejdade/" class="mobile-nav-pill">Килими Сеждаде • 14 €</a>
        <a href="{prefix}#how-it-works" class="mobile-nav-pill">−2 € за всеки следващ</a>
      </div>
    </nav>
  </header>"""


def render_shared_footer(prefix: str) -> str:
    perfume_links = "\n".join(
        f'            <li><a href="{prefix}produkt/{p["slug"]}/">{e(p["name"])} — {eur_str(p["priceEur"])} €</a></li>'
        for p in PRODUCTS if p["type"] == "perfume"
    )
    return f"""  <!-- Footer -->
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <div class="brand-wordmark" style="font-size:22px;margin-bottom:8px;">Нур Пазар</div>
          <p style="font-size:13.5px;margin:0 0 10px;max-width:340px;">
            Онлайн магазин в България за оригинални безалкохолни арабски рол-он муск парфюми Al-Rehab (6 ml) и меки кадифени килими (сеждаде). Намаление −1 € на всеки артикул + −2 € за всеки следващ в количката.
          </p>
        </div>

        <div>
          <h3 class="footer-heading">Категории &amp; Продукти</h3>
          <ul class="footer-links">
            <li><a href="{prefix}musk-parfumi/">Всички Муск Парфюми Al-Rehab — 9.00 €</a></li>
            <li><a href="{prefix}kilimi-sejdade/">Кадифени Килими и Сеждаде — 14.00 €</a></li>
            <li><a href="{prefix}produkt/kadifen-kilim-sejdade/">Кадифен Килим (Сеждаде) 70×110 см</a></li>
{perfume_links}
          </ul>
        </div>

        <div>
          <h3 class="footer-heading">Доставка &amp; Плащане</h3>
          <ul class="footer-links">
            <li>Куриери: Еконт и Спиди (до офис или адрес в цяла България)</li>
            <li>Доставка: <strong>За сметка на купувача</strong> (по тарифа на куриера)</li>
            <li>Плащане: Наложен платеж след опция Преглед</li>
            <li><a href="{prefix}#faq-section">Често задавани въпроси (ЧЗВ)</a></li>
            <li><a href="{prefix}admin.html" rel="nofollow">Админ панел (Вход)</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2026 НУР ПАЗАР България (nurpazar.com). Оригинални арабски муск парфюми и килими сеждаде.</span>
        <span>Курс за справка: 1 EUR = 1.95583 BGN</span>
      </div>
    </div>
  </footer>"""


def render_pdp_cart_script(prefix: str) -> str:
    # Minimal, zero-dependency script so "Добави в количката" and "Поръчай с Еконт / Спиди"
    # work natively with the storefront localStorage cart and visit tracker
    return f"""  <script src="{prefix}cloud-sync.js?v={CLOUD_V}"></script>
  <script>
  (function () {{
    "use strict";
    function switchPhoto(btn) {{
      var main = document.getElementById("pdp-main-img");
      if (!main) return;
      var src = btn.getAttribute("data-src");
      var alt = btn.getAttribute("data-alt");
      if (src) main.src = src;
      if (alt) main.alt = alt;
      document.querySelectorAll(".pdp-thumb-btn").forEach(function (b) {{
        b.classList.toggle("is-active", b === btn);
      }});
    }}
    document.querySelectorAll(".pdp-thumb-btn").forEach(function (btn) {{
      btn.addEventListener("click", function () {{ switchPhoto(btn); }});
    }});
    try {{
      window.NurCloud && window.NurCloud.getOrCaptureTrafficAttribution && window.NurCloud.getOrCaptureTrafficAttribution();
      if (typeof window.requestIdleCallback === "function") {{
        window.requestIdleCallback(function () {{
          window.NurCloud && window.NurCloud.trackStorefrontVisit && window.NurCloud.trackStorefrontVisit();
        }}, {{ timeout: 1200 }});
      }} else {{
        setTimeout(function () {{
          window.NurCloud && window.NurCloud.trackStorefrontVisit && window.NurCloud.trackStorefrontVisit();
        }}, 200);
      }}
    }} catch (e) {{}}
  }})();
  </script>"""


def build_head(
    title: str,
    description: str,
    canonical_url: str,
    og_image: str,
    og_type: str,
    prefix: str,
    json_ld_obj: dict[str, Any],
    robots: str = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    extra_meta: str = "",
) -> str:
    json_ld_str = json.dumps(json_ld_obj, ensure_ascii=False, indent=2)
    return f"""<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>{e(title)}</title>
  <meta name="description" content="{e(description)}" />
  <meta name="robots" content="{e(robots)}" />
  <meta name="googlebot" content="{e(robots)}" />
  <meta name="author" content="НУР ПАЗАР България" />
  <meta name="geo.region" content="BG" />
{verification_meta_tags()}  <link rel="canonical" href="{e(canonical_url)}" />
  <link rel="alternate" hreflang="bg" href="{e(canonical_url)}" />
  <link rel="alternate" hreflang="x-default" href="{e(canonical_url)}" />
  <meta property="og:type" content="{e(og_type)}" />
  <meta property="og:locale" content="bg_BG" />
  <meta property="og:site_name" content="{e(SITE_NAME)}" />
  <meta property="og:url" content="{e(canonical_url)}" />
  <meta property="og:title" content="{e(title)}" />
  <meta property="og:description" content="{e(description)}" />
  <meta property="og:image" content="{e(og_image)}" />
  <meta property="og:image:alt" content="{e(title)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{e(title)}" />
  <meta name="twitter:description" content="{e(description)}" />
  <meta name="twitter:image" content="{e(og_image)}" />
{extra_meta}  <meta name="theme-color" content="#1f1914" id="theme-color-meta" />
{favicon_links(prefix)}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="{prefix}styles.css?v={CSS_V}" />
  <script type="application/ld+json">
{json_ld_str}
  </script>
</head>"""


def update_homepage() -> None:
    index_path = ROOT / "index.html"
    raw = index_path.read_text(encoding="utf-8")

    # Build rich homepage JSON-LD @graph
    home_graph = {
        "@context": "https://schema.org",
        "@graph": [
            build_store_schema(),
            {
                "@type": "WebSite",
                "@id": f"{SITE_URL}/#website",
                "url": f"{SITE_URL}/",
                "name": "НУР ПАЗАР — Арабски Муск Парфюми & Килими",
                "inLanguage": "bg-BG",
                "publisher": {"@id": f"{SITE_URL}/#store"},
                "potentialAction": {
                    "@type": "SearchAction",
                    "target": f"{SITE_URL}/?q={{search_term_string}}",
                    "query-input": "required name=search_term_string",
                },
            },
            {
                "@type": "ItemList",
                "@id": f"{SITE_URL}/#catalog",
                "name": "Каталог Нур Пазар — Муск Парфюми Al-Rehab 6 ml и Кадифени Килими Сеждаде",
                "numberOfItems": len(PRODUCTS),
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": idx,
                        "url": f"{SITE_URL}/produkt/{p['slug']}/",
                        "item": build_product_schema(p),
                    }
                    for idx, p in enumerate(PRODUCTS, start=1)
                ],
            },
            build_faq_schema(HOME_FAQ),
        ],
    }

    new_head = build_head(
        title="НУР ПАЗАР — Арабски Муск Парфюми (9 €) & Килими Сеждаде (14 €)",
        description=(
            "Оригинални безалкохолни арабски муск парфюми Al-Rehab 6 ml (9 €) и кадифени килими сеждаде (14 €). "
            "−2 € за всеки следващ продукт. Еконт и Спиди с преглед."
        ),
        canonical_url=f"{SITE_URL}/",
        og_image=f"{SITE_URL}/images/hero-musk-collection.jpg?v=3",
        og_type="website",
        prefix="",
        json_ld_obj=home_graph,
    )

    # Replace <head>...</head>
    updated = re.sub(r"<head>.*?</head>", lambda _: new_head, raw, count=1, flags=re.DOTALL)

    # Pre-render static semantic HTML inside #perfumes-grid and #rugs-showcase-container
    perfumes_html = "\n".join(render_static_product_card(p, "") for p in PRODUCTS if p["type"] == "perfume")
    rug = next(p for p in PRODUCTS if p["type"] == "rug")
    rug_html = render_static_rug_showcase(rug, "")

    updated = re.sub(
        r'<div class="products-grid" id="perfumes-grid" aria-live="polite">.*?</div>\s*</div>\s*<!-- SECTION 2:',
        lambda _: (
            '<div class="products-grid" id="perfumes-grid" aria-live="polite">\n'
            + perfumes_html
            + '\n          </div>\n        </div>\n\n        <!-- SECTION 2:'
        ),
        updated,
        count=1,
        flags=re.DOTALL,
    )

    updated = re.sub(
        r'<div id="rugs-showcase-container" aria-live="polite">.*?</div>\s*<div class="products-grid" id="rugs-grid"',
        lambda _: (
            '<div id="rugs-showcase-container" aria-live="polite">\n'
            + rug_html
            + '\n          </div>\n          <div class="products-grid" id="rugs-grid"'
        ),
        updated,
        count=1,
        flags=re.DOTALL,
    )

    # Add explicit width/height on hero image for zero CLS
    updated = updated.replace(
        '<img src="images/hero-musk-collection.jpg?v=3" alt="Оригинални муск парфюми за мазане Al-Rehab Crown Perfumes 6 ml рол-он — Choco Musk, Musk Al Madinah и Zahrat Hawaii" fetchpriority="high" />',
        '<img src="images/hero-musk-collection.jpg?v=3" alt="Оригинални муск парфюми за мазане Al-Rehab Crown Perfumes 6 ml рол-он — Choco Musk, Musk Al Madinah и Zahrat Hawaii" width="1152" height="864" fetchpriority="high" />',
    )

    # Insert or refresh FAQ section right before </main>
    faq_block = render_faq_section(
        title="Въпроси за муск парфюмите Al-Rehab, килимите сеждаде и доставката",
        subtitle="Всичко най-важно за оригиналните 0% алкохол рол-он парфюмни масла, отстъпките в количката и поръчката с Еконт и Спиди.",
        faqs=HOME_FAQ,
    )
    if 'id="faq-section"' in updated:
        updated = re.sub(
            r'    <!-- FAQ Section \(Visible \+ FAQPage Structured Data\) -->.*?</section>\s*</main>',
            lambda _: faq_block + "\n  </main>",
            updated,
            count=1,
            flags=re.DOTALL,
        )
    else:
        updated = updated.replace("  </main>", faq_block + "\n  </main>", 1)

    # Enhance footer links on homepage so Google discovers every category & product page directly from root
    perfume_footer_links = "\n".join(
        f'            <li><a href="produkt/{p["slug"]}/">{e(p["shortName"])} ({e(p["bgName"])})</a></li>'
        for p in PRODUCTS if p["type"] == "perfume"
    )
    new_footer_catalog = f"""        <div>
          <h3 class="footer-heading">Каталог &amp; Страници</h3>
          <ul class="footer-links">
            <li><a href="musk-parfumi/">Муск Парфюми Al-Rehab 6 ml — 9.00 €</a></li>
            <li><a href="kilimi-sejdade/">Кадифени Килими (Сеждаде) — 14.00 €</a></li>
            <li><a href="produkt/kadifen-kilim-sejdade/">Килим Сеждаде 70×110 см</a></li>
{perfume_footer_links}
            <li><button type="button" class="footer-link-btn" id="footer-orders-btn">Моите поръчки &amp; Статус</button></li>
            <li><a href="admin.html" id="footer-admin-link" rel="nofollow">Админ панел (Вход)</a></li>
          </ul>
        </div>"""

    updated = re.sub(
        r'        <div>\s*<h3 class="footer-heading">Каталог.*?</ul>\s*</div>',
        lambda _: new_footer_catalog,
        updated,
        count=1,
        flags=re.DOTALL,
    )

    # Bump script cache-bust versions
    updated = re.sub(r'cloud-sync\.js\?v=\d+', f'cloud-sync.js?v={CLOUD_V}', updated)
    updated = re.sub(r'app\.js\?v=\d+', f'app.js?v={APP_V}', updated)

    index_path.write_text(updated, encoding="utf-8")
    print(f"Updated {index_path.relative_to(ROOT)}")

    admin_path = ROOT / "admin.html"
    if admin_path.exists():
        admin_html = admin_path.read_text(encoding="utf-8")
        admin_updated = re.sub(r'styles\.css\?v=\d+', f'styles.css?v={CSS_V}', admin_html)
        admin_updated = re.sub(r'cloud-sync\.js\?v=\d+', f'cloud-sync.js?v={CLOUD_V}', admin_updated)
        if admin_updated != admin_html:
            admin_path.write_text(admin_updated, encoding="utf-8")
            print(f"Updated {admin_path.relative_to(ROOT)} asset versions")


def build_product_pages() -> None:
    for p in PRODUCTS:
        prefix = "../../"
        out_dir = ROOT / "produkt" / p["slug"]
        out_dir.mkdir(parents=True, exist_ok=True)
        canonical = f"{SITE_URL}/produkt/{p['slug']}/"
        cat_label = "Муск Парфюми" if p["type"] == "perfume" else "Килими & Сеждаде"
        cat_path = "musk-parfumi/" if p["type"] == "perfume" else "kilimi-sejdade/"
        cat_url = f"{SITE_URL}/{cat_path}"

        graph = {
            "@context": "https://schema.org",
            "@graph": [
                build_store_schema(),
                build_product_schema(p),
                build_breadcrumb_schema([
                    ("Начало", f"{SITE_URL}/"),
                    (cat_label, cat_url),
                    (p["name"], canonical),
                ]),
                build_faq_schema(p["faq"]),
            ],
        }

        extra_meta = (
            f'  <meta property="product:price:amount" content="{eur_str(p["priceEur"])}" />\n'
            f'  <meta property="product:price:currency" content="EUR" />\n'
            f'  <meta property="product:availability" content="in stock" />\n'
        )

        head_html = build_head(
            title=p["seoTitle"],
            description=p["seoDescription"],
            canonical_url=canonical,
            og_image=f"{SITE_URL}/{p['image']}",
            og_type="product",
            prefix=prefix,
            json_ld_obj=graph,
            extra_meta=extra_meta,
        )

        # Build media column (single or multi-gallery)
        if p.get("gallery"):
            thumbs = "\n".join(
                f"""              <button type="button" class="pdp-thumb-btn{' is-active' if i == 0 else ''}" data-src="{e(prefix + g[0])}" data-alt="{e(g[2])}" aria-label="Снимка {i + 1}">
                <img src="{e(prefix + g[0])}" alt="{e(g[2])}" width="864" height="1152" loading="lazy" />
              </button>"""
                for i, g in enumerate(p["gallery"])
            )
            media_html = f"""          <div class="pdp-media-col">
            <div class="pdp-main-photo">
              <img id="pdp-main-img" src="{e(prefix + p['gallery'][0][0])}" alt="{e(p['gallery'][0][2])}" width="864" height="1152" fetchpriority="high" />
            </div>
            <div class="pdp-thumb-row">
{thumbs}
            </div>
          </div>"""
        else:
            media_html = f"""          <div class="pdp-media-col">
            <div class="pdp-main-photo">
              <img id="pdp-main-img" src="{e(prefix + p['image'])}" alt="{e(p['name'])} — оригинален 6 ml безалкохолен муск парфюм за мазане" width="864" height="1152" fetchpriority="high" />
            </div>
          </div>"""

        # Build specs rows
        spec_labels = {
            "format": "Опаковка / Размер",
            "composition": "Състав",
            "scent": "Ароматни нотки",
            "audience": "Подходящ за",
            "origin": "Производител",
            "topMaterial": "Лицев плат",
            "backingMaterial": "Долна основа",
            "edges": "Кант & ресни",
            "color": "Цвят & дизайн",
        }
        specs_rows = "\n".join(
            f'              <div class="spec-row"><span class="spec-label">{e(spec_labels.get(k, k))}</span><span>{e(v)}</span></div>'
            for k, v in p["specs"].items()
        )

        # Related products (4 items: prioritize same category + rug/perfume cross-sell for strong internal linking)
        others = [x for x in PRODUCTS if x["id"] != p["id"]]
        if p["type"] == "perfume":
            related = [x for x in others if x["type"] == "perfume"][:3] + [x for x in others if x["type"] == "rug"][:1]
        else:
            related = others[:4]

        related_cards = "\n".join(
            f"""            <article class="product-card">
              <a href="{prefix}produkt/{r['slug']}/" class="product-media" style="display:block;">
                <img src="{e(prefix + r['image'])}" alt="{e(r['name'])}" width="864" height="1152" loading="lazy" decoding="async" />
              </a>
              <div class="product-body">
                <div class="product-meta-top"><span>{e(r['subtitle'])}</span></div>
                <h3 class="product-name"><a class="product-name-link" href="{prefix}produkt/{r['slug']}/">{e(r['name'])}</a></h3>
                <p class="product-notes-line">{e(r['shortNotes'])}</p>
                <div class="product-footer">
                  <div class="price-block">
                    <div class="price-main-group">
                      <span class="price-old-strike">{eur_str(r['oldPriceEur'])} €</span>
                      <span class="price-eur-main">{eur_str(r['priceEur'])} €</span>
                    </div>
                    <span class="price-bgn-sub">{bgn_str(r['priceEur'])} лв.</span>
                  </div>
                  <div class="card-actions">
                    <a href="{prefix}produkt/{r['slug']}/" class="add-bag-btn" style="text-align:center;">Виж продукта</a>
                    <a href="{prefix}?add={e(r['id'])}&amp;checkout=1" class="quick-econt-btn" style="text-align:center;">Поръчай</a>
                  </div>
                </div>
              </div>
            </article>"""
            for r in related
        )

        promo_example = (
            "1 муск = 9.00 € • 2 муска = 16.00 € • 3 муска = 23.00 €"
            if p["type"] == "perfume"
            else "1 килим = 14.00 € • Килим + Муск = 21.00 € • 2 килима = 26.00 €"
        )

        faq_html = render_faq_section(
            title=f"Често задавани въпроси за {p['shortName']}",
            subtitle="Подробна информация за оригиналността, трайността, отстъпките и доставката с Еконт и Спиди.",
            faqs=p["faq"],
            section_id="product-faq",
        )

        page_html = f"""<!DOCTYPE html>
<html lang="bg">
{head_html}
<body>
{render_shared_header(prefix, active='musk' if p['type'] == 'perfume' else 'rugs')}

  <main>
    <nav class="seo-breadcrumb" aria-label="Навигационна пътека">
      <div class="container">
        <ol>
          <li><a href="{prefix}">Нур Пазар</a></li>
          <li><a href="{prefix}{cat_path}">{e(cat_label)}</a></li>
          <li aria-current="page">{e(p['shortName'])}</li>
        </ol>
      </div>
    </nav>

    <section class="pdp-section">
      <div class="container">
        <div class="pdp-grid">
{media_html}
          <div class="pdp-info-col">
            <span class="eyebrow-label">{e(p['badge'])} • Реална наличност</span>
            <h1 class="pdp-title">{e(p['name'])}</h1>
            <p class="pdp-subtitle">{e(p['subtitle'])}</p>

            <div class="pdp-price-card">
              <div class="pdp-price-line">
                <span class="pdp-price-old">{eur_str(p['oldPriceEur'])} €</span>
                <span class="pdp-price-current">{eur_str(p['priceEur'])} €</span>
                <span class="pdp-price-bgn">({bgn_str(p['priceEur'])} лв.)</span>
              </div>
              <div class="pdp-promo-strip">
                🎁 Промо −1.00 € + още −2.00 € за всеки следващ продукт в количката! ({e(promo_example)})
              </div>
            </div>

            <div class="pdp-cta-row">
              <a href="{prefix}?add={e(p['id'])}&amp;checkout=1" class="btn-primary" style="text-align:center;">
                Поръчай с Еконт / Спиди
              </a>
              <a href="{prefix}?product={e(p['id'])}" class="btn-secondary" style="text-align:center;">
                Отвори в каталога
              </a>
            </div>

            <div class="pdp-trust-pills">
              <span class="pdp-trust-pill">✓ Наложен платеж + Преглед</span>
              <span class="pdp-trust-pill">✓ Еконт и Спиди (1–2 раб. дни)</span>
              <span class="pdp-trust-pill">{'✓ 0% Алкохол (Оригинален Al-Rehab)' if p['type'] == 'perfume' else '✓ Противоплъзгащ гръб + Златни ресни'}</span>
            </div>

            <p class="pdp-desc">{e(p['description'])}</p>
            <p class="pdp-desc">{e(p['extendedCopy'])}</p>

            <div class="specs-box">
{specs_rows}
            </div>
          </div>
        </div>
      </div>
    </section>

{faq_html}

    <section class="pdp-related-section" aria-labelledby="related-heading">
      <div class="container">
        <span class="eyebrow-label">Комбинирайте и спестете −2.00 € за всеки следващ артикул</span>
        <h2 class="section-title" id="related-heading" style="margin-top:0;">Други популярни предложения в Нур Пазар</h2>
        <div class="pdp-related-grid">
{related_cards}
        </div>
      </div>
    </section>
  </main>

{render_shared_footer(prefix)}
{render_pdp_cart_script(prefix)}
</body>
</html>
"""
        out_file = out_dir / "index.html"
        out_file.write_text(page_html, encoding="utf-8")
        print(f"Generated {out_file.relative_to(ROOT)}")


def build_category_pages() -> None:
    categories = [
        {
            "dir": "musk-parfumi",
            "active": "musk",
            "name": "Арабски Муск Парфюми за Мазане (Al-Rehab 6 ml)",
            "crumb": "Муск Парфюми",
            "title": "Арабски Муск Парфюми Al-Rehab 6 ml (9 €) | Нур Пазар",
            "description": (
                "Оригинални безалкохолни рол-он муск парфюми Al-Rehab 6 ml (Choco Musk, White Musk, Musk Al Madinah) — "
                "9 € (17.60 лв.). −2 € за следващ. Еконт и Спиди."
            ),
            "ogImage": f"{SITE_URL}/images/hero-musk-collection.jpg?v=3",
            "eyebrow": "Колекция Al-Rehab Crown Perfumes • 0% Алкохол • 6 ml Рол-он",
            "lead": (
                "Открийте всички 8 оригинални концентрирани безалкохолни парфюмни масла Al-Rehab 6 ml рол-он за мазане. "
                "Всеки муск е намален от 10.00 € на 9.00 € (17.60 лв.), а за всеки следващ (2-ри, 3-ти...) добавен продукт "
                "в количката получавате автоматично още −2.00 € отстъпка — 2 муска за 16.00 €, 3 муска за 23.00 €!"
            ),
            "items": [p for p in PRODUCTS if p["type"] == "perfume"],
            "faq": [
                (
                    "Кои са най-популярните аромати Al-Rehab 6 ml в Нур Пазар?",
                    "Най-предпочитани от нашите клиенти са сладкият Choco Musk (Шоко Муск), чистият White Musk (Бял Муск) и класическият Musk Al Madinah, както и плодовият Zahrat Hawaii и свежите мъжки Blue и Strovolos."
                ),
                (
                    "Каква е разликата между рол-он парфюмно масло и спрей парфюм?",
                    "Рол-он мускът е 100% концентрирано парфюмно масло без алкохол. Нанася се директно върху кожата, не изсъхва със спиртна миризма, много е икономичен и изключително компактен за носене в джоб или чанта."
                ),
                (
                    "Как да поръчам няколко различни аромата с отстъпка?",
                    "Просто добавете желаните аромати в количката на началната страница или кликнете „Поръчай“ под всеки муск — отстъпката −2.00 € за всеки следващ продукт се начислява автоматично."
                ),
            ],
        },
        {
            "dir": "kilimi-sejdade",
            "active": "rugs",
            "name": "Кадифени Килими и Сеждаде (Молитвено Килимче 70×110 см)",
            "crumb": "Килими & Сеждаде",
            "title": "Кадифени Килими Сеждаде 70×110 см (14 €) | Нур Пазар",
            "description": (
                "Мек кадифен килим сеждаде (молитвено килимче 70×110 см) с противоплъзгащ гръб и златни ресни — "
                "14 € (27.38 лв.). Еконт и Спиди с преглед."
            ),
            "ogImage": f"{SITE_URL}/images/rug-real-main.jpg?v=3",
            "eyebrow": "Мек Микроплюш / Кадифе • Противоплъзгащ Гръб • ~ 70 × 110 см",
            "lead": (
                "Меки и стабилни кадифени килими (сеждаде / молитвени килимчета) с нежен кремав микроплюш, "
                "елегантна медно-кафява арка (михраб), златисти ресни и специална противоплъзгаща основа със силиконови точки. "
                "Промо цена 14.00 € (от 15.00 €) + автоматично −2.00 € при комбиниране с втори килим или муск парфюм!"
            ),
            "items": [p for p in PRODUCTS if p["type"] == "rug"],
            "faq": PRODUCTS[-1]["faq"],
        },
    ]

    for cat in categories:
        prefix = "../"
        out_dir = ROOT / cat["dir"]
        out_dir.mkdir(parents=True, exist_ok=True)
        canonical = f"{SITE_URL}/{cat['dir']}/"

        graph = {
            "@context": "https://schema.org",
            "@graph": [
                build_store_schema(),
                {
                    "@type": "CollectionPage",
                    "@id": f"{canonical}#collection",
                    "url": canonical,
                    "name": cat["name"],
                    "description": cat["description"],
                    "inLanguage": "bg-BG",
                    "mainEntity": {
                        "@type": "ItemList",
                        "numberOfItems": len(cat["items"]),
                        "itemListElement": [
                            {
                                "@type": "ListItem",
                                "position": idx,
                                "url": f"{SITE_URL}/produkt/{p['slug']}/",
                                "item": build_product_schema(p),
                            }
                            for idx, p in enumerate(cat["items"], start=1)
                        ],
                    },
                },
                build_breadcrumb_schema([
                    ("Начало", f"{SITE_URL}/"),
                    (cat["crumb"], canonical),
                ]),
                build_faq_schema(cat["faq"]),
            ],
        }

        head_html = build_head(
            title=cat["title"],
            description=cat["description"],
            canonical_url=canonical,
            og_image=cat["ogImage"],
            og_type="website",
            prefix=prefix,
            json_ld_obj=graph,
        )

        if cat["active"] == "musk":
            cards_html = "\n".join(
                f"""            <article class="product-card">
              <a href="{prefix}produkt/{p['slug']}/" class="product-media" style="display:block;">
                <div class="product-badges">
                  <span class="product-tag alcohol-free">{e(p['badge'])}</span>
                  <span class="product-tag promo-discount-tag">−1.00 € Промо</span>
                </div>
                <img src="{e(prefix + p['image'])}" alt="{e(p['name'])} — 6 ml безалкохолен муск" width="864" height="1152" loading="lazy" decoding="async" />
              </a>
              <div class="product-body">
                <div class="product-meta-top"><span>{e(p['subtitle'])}</span></div>
                <h2 class="product-name"><a class="product-name-link" href="{prefix}produkt/{p['slug']}/">{e(p['name'])}</a></h2>
                <p class="product-notes-line">{e(p['shortNotes'])}</p>
                <a class="product-page-micro-link" href="{prefix}produkt/{p['slug']}/">Подробно описание и състав →</a>
                <div class="product-footer">
                  <div class="price-block">
                    <div class="price-main-group">
                      <span class="price-old-strike">{eur_str(p['oldPriceEur'])} €</span>
                      <span class="price-eur-main">{eur_str(p['priceEur'])} €</span>
                    </div>
                    <span class="price-bgn-sub">{bgn_str(p['priceEur'])} лв.</span>
                  </div>
                  <div class="bundle-hint-note">+ още −2.00 € за всеки следващ в количката</div>
                  <div class="card-actions">
                    <a href="{prefix}produkt/{p['slug']}/" class="add-bag-btn" style="text-align:center;">Виж детайли</a>
                    <a href="{prefix}?add={e(p['id'])}&amp;checkout=1" class="quick-econt-btn" style="text-align:center;">Поръчай</a>
                  </div>
                </div>
              </div>
            </article>"""
                for p in cat["items"]
            )
            body_catalog = f'        <div class="products-grid">\n{cards_html}\n        </div>'
        else:
            rug = cat["items"][0]
            g0, g1, g2 = rug["gallery"]
            body_catalog = f"""        <article class="featured-rug-showcase">
          <div class="rug-gallery-trio">
            <a href="{prefix}produkt/{rug['slug']}/" class="rug-gallery-frame main-frame">
              <img src="{e(prefix + g0[0])}" alt="{e(g0[2])}" width="864" height="1152" fetchpriority="high" />
              <span class="rug-angle-caption">1. Цял вид в студио</span>
            </a>
            <div class="rug-gallery-stack">
              <a href="{prefix}produkt/{rug['slug']}/" class="rug-gallery-frame">
                <img src="{e(prefix + g1[0])}" alt="{e(g1[2])}" width="864" height="1152" loading="lazy" />
                <span class="rug-angle-caption">2. Мек микроплюш &amp; ресни</span>
              </a>
              <a href="{prefix}produkt/{rug['slug']}/" class="rug-gallery-frame">
                <img src="{e(prefix + g2[0])}" alt="{e(g2[2])}" width="864" height="1152" loading="lazy" />
                <span class="rug-angle-caption">3. Противоплъзгащ гръб</span>
              </a>
            </div>
          </div>
          <div class="rug-showcase-body">
            <span class="eyebrow-label" style="margin-bottom:4px;">{e(rug['badge'])}</span>
            <h2 class="rug-showcase-title"><a class="product-name-link" href="{prefix}produkt/{rug['slug']}/">{e(rug['name'])}</a></h2>
            <p class="rug-showcase-desc">{e(rug['description'])}</p>
            <div class="specs-box" style="margin:0 0 16px;">
              <div class="spec-row"><span class="spec-label">Лицев плат</span><span>{e(rug['specs']['topMaterial'])}</span></div>
              <div class="spec-row"><span class="spec-label">Долен гръб</span><span>{e(rug['specs']['backingMaterial'])}</span></div>
              <div class="spec-row"><span class="spec-label">Кант &amp; ресни</span><span>{e(rug['specs']['edges'])}</span></div>
              <div class="spec-row"><span class="spec-label">Размер</span><span>{e(rug['specs']['format'])}</span></div>
            </div>
            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <span style="font-size:17px;font-weight:600;color:var(--ink-muted);text-decoration:line-through;margin-right:8px;">{eur_str(rug['oldPriceEur'])} €</span>
                <span style="font-size:26px;font-weight:800;color:var(--ink-primary);">{eur_str(rug['priceEur'])} €</span>
                <span style="font-size:14px;font-weight:600;color:var(--ink-muted);margin-left:6px;">({bgn_str(rug['priceEur'])} лв.)</span>
              </div>
              <span style="font-size:12px;color:var(--ink-muted);font-weight:600;">+ доставка за сметка на купувача</span>
            </div>
            <div class="rug-showcase-actions">
              <a href="{prefix}?add={e(rug['id'])}&amp;checkout=1" class="btn-primary">Поръчай с Еконт / Спиди</a>
              <a href="{prefix}produkt/{rug['slug']}/" class="btn-secondary">Пълна страница на продукта</a>
            </div>
          </div>
        </article>"""

        page_html = f"""<!DOCTYPE html>
<html lang="bg">
{head_html}
<body>
{render_shared_header(prefix, active=cat['active'])}

  <main>
    <nav class="seo-breadcrumb" aria-label="Навигационна пътека">
      <div class="container">
        <ol>
          <li><a href="{prefix}">Нур Пазар</a></li>
          <li aria-current="page">{e(cat['crumb'])}</li>
        </ol>
      </div>
    </nav>

    <section class="category-hero">
      <div class="container">
        <div class="category-hero-card">
          <span class="eyebrow-label">{e(cat['eyebrow'])}</span>
          <h1 class="category-hero-title">{e(cat['name'])}</h1>
          <p class="category-hero-lead">{e(cat['lead'])}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <a href="{prefix}" class="btn-primary">Към пълния каталог &amp; количката</a>
            <a href="{prefix}{'kilimi-sejdade/' if cat['active'] == 'musk' else 'musk-parfumi/'}" class="btn-secondary">
              {'Виж и Кадифените Килими (14 €)' if cat['active'] == 'musk' else 'Виж и Муск Парфюмите Al-Rehab (9 €)'}
            </a>
          </div>
        </div>
      </div>
    </section>

    <section class="catalog-wrapper" style="padding-top:20px;">
      <div class="container">
{body_catalog}
      </div>
    </section>

{render_faq_section(
    title=f"Често задавани въпроси — {cat['crumb']}",
    subtitle="Ясна информация за продуктите, цените и доставката в цяла България.",
    faqs=cat['faq'],
    section_id="category-faq",
)}
  </main>

{render_shared_footer(prefix)}
{render_pdp_cart_script(prefix)}
</body>
</html>
"""
        out_file = out_dir / "index.html"
        out_file.write_text(page_html, encoding="utf-8")
        print(f"Generated {out_file.relative_to(ROOT)}")


def build_404_page() -> None:
    head_html = build_head(
        title="Страницата не е намерена (404) — НУР ПАЗАР",
        description="Търсената страница не съществува. Върнете се в онлайн магазина на Нур Пазар за муск парфюми Al-Rehab и кадифени килими.",
        canonical_url=f"{SITE_URL}/404.html",
        og_image=f"{SITE_URL}/images/hero-musk-collection.jpg?v=3",
        og_type="website",
        prefix="/",
        json_ld_obj={"@context": "https://schema.org", "@type": "WebPage", "name": "404 — Нур Пазар"},
        robots="noindex, follow",
    )
    page_html = f"""<!DOCTYPE html>
<html lang="bg">
{head_html}
<body>
{render_shared_header("/", active="")}

  <main>
    <section class="not-found-section">
      <div class="container">
        <div class="not-found-card">
          <div class="not-found-code">404</div>
          <h1 class="pdp-title" style="margin-top:0;">Тази страница не беше намерена</h1>
          <p class="pdp-desc" style="margin-bottom:24px;">
            Възможно е адресът да е изписан грешно или страницата да е преместена. Разгледайте нашите оригинални муск парфюми Al-Rehab и кадифени килими (сеждаде).
          </p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <a href="/" class="btn-primary">Начална страница</a>
            <a href="/musk-parfumi/" class="btn-secondary">Муск Парфюми (9 €)</a>
            <a href="/kilimi-sejdade/" class="btn-secondary">Килими Сеждаде (14 €)</a>
          </div>
        </div>
      </div>
    </section>
  </main>

{render_shared_footer("/")}
</body>
</html>
"""
    (ROOT / "404.html").write_text(page_html, encoding="utf-8")
    print("Generated 404.html (SEO-safe noindex)")


def build_sitemap_and_robots() -> None:
    url_entries: list[str] = []

    def add_url(loc: str, priority: str, changefreq: str, images: list[tuple[str, str, str]]) -> None:
        img_xml = "\n".join(
            f"""    <image:image>
      <image:loc>{e(img_loc)}</image:loc>
      <image:title>{e(img_title)}</image:title>
      <image:caption>{e(img_caption)}</image:caption>
    </image:image>"""
            for img_loc, img_title, img_caption in images
        )
        entry = f"""  <url>
    <loc>{e(loc)}</loc>
    <lastmod>{TODAY}</lastmod>
    <changefreq>{changefreq}</changefreq>
    <priority>{priority}</priority>
{img_xml}
  </url>"""
        url_entries.append(entry)

    # Homepage
    add_url(
        f"{SITE_URL}/",
        "1.0",
        "weekly",
        [
            (
                f"{SITE_URL}/images/hero-musk-collection.jpg",
                "Нур Пазар — Арабски Муск Парфюми Al-Rehab 6 ml",
                "Колекция оригинални безалкохолни рол-он парфюми за мазане Al-Rehab Crown Perfumes 6 ml",
            ),
            (
                f"{SITE_URL}/images/rug-real-main.jpg",
                "Кадифен Килим Сеждаде 70×110 см с противоплъзгащ гръб",
                "Мек кремав микроплюш молитвен килим (сеждаде) със силиконова противоплъзгаща основа и златисти ресни",
            ),
        ],
    )

    # Category pages
    add_url(
        f"{SITE_URL}/musk-parfumi/",
        "0.9",
        "weekly",
        [
            (
                f"{SITE_URL}/{p['imageClean']}",
                p["name"],
                f"{p['name']} — {p['shortNotes']}",
            )
            for p in PRODUCTS if p["type"] == "perfume"
        ],
    )
    add_url(
        f"{SITE_URL}/kilimi-sejdade/",
        "0.9",
        "weekly",
        [
            (
                f"{SITE_URL}/{g[1]}",
                "Кадифен Килим Сеждаде с Противоплъзгаща Основа",
                g[2],
            )
            for g in PRODUCTS[-1]["gallery"]
        ],
    )

    # Product pages
    for p in PRODUCTS:
        if p.get("gallery"):
            imgs = [(f"{SITE_URL}/{g[1]}", p["name"], g[2]) for g in p["gallery"]]
        else:
            imgs = [(f"{SITE_URL}/{p['imageClean']}", p["name"], f"{p['name']} — {p['shortNotes']}")]
        add_url(f"{SITE_URL}/produkt/{p['slug']}/", "0.8", "weekly", imgs)

    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n'
        '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
        + "\n".join(url_entries)
        + "\n</urlset>\n"
    )
    (ROOT / "sitemap.xml").write_text(sitemap_xml, encoding="utf-8")
    print(f"Generated sitemap.xml ({len(url_entries)} URLs)")

    robots_txt = (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin.html\n"
        "Disallow: /admin/\n"
        "Disallow: /backend/\n"
        "Disallow: /scripts/\n"
        "\n"
        f"Sitemap: {SITE_URL}/sitemap.xml\n"
    )
    (ROOT / "robots.txt").write_text(robots_txt, encoding="utf-8")
    print("Generated robots.txt")


def main() -> None:
    update_homepage()
    build_category_pages()
    build_product_pages()
    build_404_page()
    build_sitemap_and_robots()
    print("Done! All SEO assets built cleanly.")


if __name__ == "__main__":
    main()
