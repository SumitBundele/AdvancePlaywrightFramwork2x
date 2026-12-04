/**
 * Minimal Gherkin parser. Supports Feature, Background, Scenario,
 * Scenario Outline, tags, steps, data tables and Examples tables.
 */
export function parseFeature(text, file = 'feature') {
    const feature = {
        file,
        name: 'Untitled feature',
        description: [],
        tags: [],
        background: null,
        scenarios: [],
    };

    let pendingTags = [];
    let current = null;
    let lastStep = null;
    let inExamples = false;

    for (const raw of String(text).split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || line.startsWith('#')) continue;

        if (line.startsWith('@')) {
            pendingTags.push(...line.split(/\s+/).filter((token) => token.startsWith('@')));
            continue;
        }

        const featureMatch = line.match(/^Feature:\s*(.*)$/i);
        if (featureMatch) {
            feature.name = featureMatch[1].trim();
            feature.tags = [...pendingTags];
            pendingTags = [];
            current = null;
            lastStep = null;
            inExamples = false;
            continue;
        }

        const backgroundMatch = line.match(/^Background:\s*(.*)$/i);
        if (backgroundMatch) {
            current = { name: 'Background', tags: [], steps: [], description: [], background: true };
            feature.background = current;
            lastStep = null;
            inExamples = false;
            continue;
        }

        const scenarioMatch = line.match(/^Scenario(?: Outline)?:\s*(.*)$/i);
        if (scenarioMatch) {
            current = {
                name: scenarioMatch[1].trim(),
                tags: [...pendingTags],
                steps: [],
                description: [],
                background: false,
                outline: /outline/i.test(line),
                examples: [],
            };
            pendingTags = [];
            lastStep = null;
            inExamples = false;
            feature.scenarios.push(current);
            continue;
        }

        const stepMatch = line.match(/^(Given|When|Then|And|But)\s+(.+)$/i);
        if (stepMatch && current) {
            lastStep = { keyword: stepMatch[1], text: stepMatch[2].trim(), table: [] };
            current.steps.push(lastStep);
            continue;
        }

        if (line.startsWith('|') && lastStep) {
            const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
            lastStep.table.push(cells);
            continue;
        }

        if (/^Examples:/i.test(line)) {
            inExamples = true;
            continue;
        }

        if (inExamples) continue;
        if (current && current.steps.length === 0) current.description.push(line);
        else if (!current) feature.description.push(line);
    }

    return feature;
}

export function featureTags(feature) {
    return new Set(feature.tags.map((tag) => tag.toLowerCase()));
}

export function allSteps(feature, scenario) {
    const backgroundSteps = feature.background?.steps ?? [];
    return [
        ...backgroundSteps.map((step) => ({ ...step, fromBackground: true })),
        ...scenario.steps.map((step) => ({ ...step, fromBackground: false })),
    ];
}

export function quotedValues(text) {
    return [...String(text).matchAll(/"([^"]*)"/g)].map((match) => match[1]);
}
