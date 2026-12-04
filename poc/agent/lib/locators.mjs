function attrsOf(input) {
    const attrs = {};
    const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g;
    let match;
    while ((match = re.exec(input))) {
        attrs[match[1].toLowerCase()] = match[3] ?? match[4] ?? match[5] ?? '';
    }
    return attrs;
}

function cleanText(input) {
    return String(input)
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim();
}

function collectLabels(html) {
    const labels = {};
    const re = /<label\b([^>]*)>([\s\S]*?)<\/label>/gi;
    let match;
    while ((match = re.exec(html))) {
        const attrs = attrsOf(match[1]);
        if (attrs.for) labels[attrs.for] = cleanText(match[2]);
    }
    return labels;
}

export function parseHtmlElements(html) {
    const labels = collectLabels(html);
    const elements = [];

    const inputRe = /<input\b([^>]*)\/?>/gi;
    let match;
    while ((match = inputRe.exec(html))) {
        const attrs = attrsOf(match[1]);
        elements.push({
            tag: 'input',
            role: attrs.type === 'checkbox' || attrs.type === 'radio' ? attrs.type : 'textbox',
            attrs,
            label: labels[attrs.id] ?? '',
            text: '',
        });
    }

    const containerRe = /<(button|a|select|textarea)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
    while ((match = containerRe.exec(html))) {
        const tag = match[1].toLowerCase();
        const attrs = attrsOf(match[2]);
        const text = cleanText(match[3]);
        const role = tag === 'a' ? 'link' : tag === 'button' ? 'button' : tag === 'select' ? 'combobox' : 'textbox';
        elements.push({
            tag,
            role,
            attrs,
            label: labels[attrs.id] ?? '',
            text,
        });
    }

    return elements;
}

function accessibleName(element) {
    return (
        element.attrs['aria-label'] ||
        element.label ||
        element.text ||
        element.attrs.placeholder ||
        element.attrs.name ||
        element.attrs.id ||
        ''
    );
}

function suggestionsFor(element) {
    const suggestions = [];
    const name = accessibleName(element);
    const add = (rank, locator, note) => {
        if (!suggestions.some((item) => item.locator === locator)) {
            suggestions.push({ rank, locator, note });
        }
    };

    if (element.label) {
        add(1, `page.getByLabel('${element.label.replaceAll("'", "\\'")}')`, 'Visible label; resilient to DOM and data-test changes.');
    }
    if ((element.tag === 'button' || element.tag === 'a') && name) {
        add(1, `page.getByRole('${element.role}', { name: '${name.replaceAll("'", "\\'")}' })`, 'Accessible role and name; preferred for user-facing controls.');
    }
    if (element.tag === 'select' && name) {
        add(1, `page.getByRole('combobox', { name: '${name.replaceAll("'", "\\'")}' })`, 'Accessible combobox name.');
    }
    if (element.attrs['data-test']) {
        add(2, `page.getByTestId('${element.attrs['data-test']}')`, 'Stable test id when the team owns the attribute.');
    }
    if (element.attrs.placeholder) {
        add(2, `page.getByPlaceholder('${element.attrs.placeholder.replaceAll("'", "\\'")}')`, 'Placeholder is user-visible but can change with copy.');
    }
    if (element.attrs.id) {
        add(3, `page.locator('#${element.attrs.id}')`, 'Id is stable if the application preserves it.');
    }
    if (element.attrs.name) {
        add(3, `page.locator('[name="${element.attrs.name}"]')`, 'Name attribute is often stable for form controls.');
    }
    if ((element.tag === 'button' || element.tag === 'a') && element.text) {
        add(3, `page.getByText('${element.text.replaceAll("'", "\\'")}')`, 'Visible text; watch for copy changes and duplicates.');
    }
    if (suggestions.length === 0) {
        add(4, `page.locator('${element.tag}')`, 'Fallback only; refine with a stable attribute.');
    }

    return suggestions.sort((a, b) => a.rank - b.rank);
}

function haystack(element) {
    return [
        element.tag,
        element.role,
        element.attrs.id,
        element.attrs.name,
        element.attrs['data-test'],
        element.attrs['aria-label'],
        element.attrs.placeholder,
        element.attrs.type,
        element.label,
        element.text,
    ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
}

const SYNONYMS = {
    login: ['login', 'log in', 'sign in', 'sign-in', 'signin', 'submit'],
    signin: ['login', 'log in', 'sign in', 'sign-in', 'signin', 'submit'],
    submit: ['submit', 'sign in', 'login', 'place order', 'save'],
    username: ['username', 'user name', 'user', 'email', 'login'],
    user: ['username', 'user name', 'user'],
    name: ['name', 'first name', 'last name', 'username'],
    password: ['password', 'pass', 'pwd'],
    pass: ['password', 'pass', 'pwd'],
    button: ['button', 'submit'],
    input: ['input', 'textbox'],
    cart: ['cart', 'basket'],
    basket: ['cart', 'basket'],
    badge: ['badge', 'count'],
    count: ['badge', 'count'],
    checkout: ['checkout', 'payment'],
    first: ['first name', 'firstname'],
    last: ['last name', 'lastname'],
    postal: ['postal code', 'postalcode', 'zip', 'postcode'],
    code: ['postal code', 'postalcode', 'zip', 'postcode'],
    remove: ['remove', 'delete'],
    add: ['add', 'add to cart'],
};

function selectorToken(value) {
    return String(value)
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((token) => token && !['data', 'test', 'button', 'link', 'input', 'the', 'a'].includes(token));
}

export function suggestLocators(html, intent = '') {
    const elements = parseHtmlElements(html);
    const intentTokens = selectorToken(intent);
    const rows = [];

    for (const element of elements) {
        const elementHaystack = haystack(element);
        const intentScore = intentTokens.reduce((score, token) => {
            const group = SYNONYMS[token] ?? [token];
            return score + (group.some((synonym) => elementHaystack.includes(synonym)) ? 1 : 0);
        }, 0);
        if (intentTokens.length > 0 && intentScore === 0) continue;

        const name = accessibleName(element) || '(unnamed)';
        for (const suggestion of suggestionsFor(element)) {
            rows.push({
                element: `<${element.tag}> ${name}`,
                dataTest: element.attrs['data-test'] ?? '',
                role: element.role,
                locator: suggestion.locator,
                rank: suggestion.rank,
                note: suggestion.note,
                intentScore,
            });
        }
    }

    rows.sort((a, b) => {
        if (b.intentScore !== a.intentScore) return b.intentScore - a.intentScore;
        return a.rank - b.rank;
    });

    return rows;
}

export function suggestForMissingSelector(html, selector) {
    const dataTestMatch = selector.match(/data-test\s*=\s*["']([^"']+)["']/i);
    const testIdMatch = selector.match(/getByTestId\(\s*["']([^"']+)["']\s*\)/i);
    const value = dataTestMatch?.[1] ?? testIdMatch?.[1] ?? '';
    const elements = parseHtmlElements(html);
    const exists = value
        ? elements.some((element) => element.attrs['data-test'] === value)
        : false;

    if (exists) {
        return {
            selector,
            value,
            exists: true,
            recommendations: suggestLocators(html, value).slice(0, 6),
            note: 'The selector still exists in the supplied HTML. The failure may be caused by a different page state or timing issue.',
        };
    }

    const tokens = selectorToken(value || selector);
    const scored = [];

    for (const element of elements) {
        const elementHaystack = haystack(element);
        let score = 0;
        for (const token of tokens) {
            const group = SYNONYMS[token] ?? [token];
            if (group.some((synonym) => elementHaystack.includes(synonym))) score += 2;
        }
        if (value && element.attrs['data-test'] === value) score += 4;
        if (tokens.includes('button') && element.tag === 'button') score += 1;
        if ((tokens.includes('login') || tokens.includes('signin') || tokens.includes('submit')) && element.tag === 'button') score += 2;
        if ((tokens.includes('username') || tokens.includes('user')) && element.tag === 'input' && element.label.toLowerCase().includes('username')) score += 2;
        if ((tokens.includes('username') || tokens.includes('user')) && element.tag === 'input') score += 1;
        if (tokens.includes('password') && element.attrs.type === 'password') score += 2;
        if (score <= 0) continue;

        const name = accessibleName(element) || '(unnamed)';
        for (const suggestion of suggestionsFor(element)) {
            scored.push({
                element: `<${element.tag}> ${name}`,
                locator: suggestion.locator,
                rank: suggestion.rank,
                score,
                note: suggestion.note,
            });
        }
    }

    scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.rank - b.rank;
    });

    const recommendations = scored.slice(0, 6).map((item) => ({
        ...item,
        confidence: item.score >= 4 ? 'high' : item.score >= 2 ? 'medium' : 'low',
    }));

    if (recommendations.length === 0) {
        for (const item of suggestLocators(html).slice(0, 6)) {
            recommendations.push({ ...item, confidence: 'low' });
        }
    }

    return {
        selector,
        value,
        exists: false,
        recommendations,
        note: 'The original selector was not found in the supplied HTML. This is consistent with a locator/UI change.',
    };
}

export function renderLocatorReport(rows, { intent = '', source = 'HTML' } = {}) {
    const lines = [];
    lines.push('# Smart Locator Recommendations');
    lines.push('');
    lines.push(`> Source: ${source}${intent ? ` | Intent: "${intent}"` : ''}`);
    lines.push('');
    lines.push('Priority order: accessible role/label (1) -> owned test id or placeholder (2) -> id/name/text (3) -> CSS fallback (4).');
    lines.push('');
    lines.push('| # | Element | Locator | Rank | Why |');
    lines.push('|---:|---|---|---:|---|');
    rows.slice(0, 25).forEach((row, index) => {
        lines.push(`| ${index + 1} | ${row.element.replaceAll('|', '\\|')} | \`${row.locator.replaceAll('|', '\\|')}\` | ${row.rank} | ${row.note.replaceAll('|', '\\|')} |`);
    });
    if (rows.length === 0) lines.push('| - | No matching elements | - | - | - |');
    lines.push('');
    lines.push('## Guardrail');
    lines.push('');
    lines.push('Locator suggestions are drafts. The tester must confirm uniqueness, visibility and business intent in the running application.');
    return `${lines.join('\n')}\n`;
}

export function renderRepairReport(result) {
    const lines = [];
    lines.push('# AI-Assisted Locator Repair');
    lines.push('');
    lines.push(`> Original selector: \`${result.selector}\``);
    lines.push('');
    lines.push(result.note);
    lines.push('');
    lines.push('## Recommended replacements');
    lines.push('');
    lines.push('| # | Confidence | Element | Replacement | Why |');
    lines.push('|---:|---|---|---|---|');
    result.recommendations.forEach((item, index) => {
        lines.push(`| ${index + 1} | ${item.confidence ?? 'medium'} | ${item.element.replaceAll('|', '\\|')} | \`${item.locator.replaceAll('|', '\\|')}\` | ${(item.note ?? '').replaceAll('|', '\\|')} |`);
    });
    if (result.recommendations.length === 0) {
        lines.push('| - | low | - | - | No confident recommendation; inspect the page manually. |');
    }
    lines.push('');
    lines.push('## Example patch (review before applying)');
    lines.push('');
    lines.push('```diff');
    lines.push(`- page.locator('${result.selector.replaceAll("'", "\\'")}')`);
    if (result.recommendations[0]) {
        lines.push(`+ ${result.recommendations[0].locator}`);
    } else {
        lines.push('+ // TODO: choose a locator after manual DOM inspection');
    }
    lines.push('```');
    lines.push('');
    lines.push('No files were changed by the assistant. Apply the patch manually only after tester approval.');
    return `${lines.join('\n')}\n`;
}
