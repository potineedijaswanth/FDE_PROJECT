// Checks the AI disclosure in a pull request description (tasks.md section 2 and section 4).
// An AI-assisted PR must carry the ai-assisted label and record the tool, the model,
// the spec task, and what the human changed.

const LABEL = 'ai-assisted';
const FIELDS = ['AI-assisted', 'Tool', 'Model', 'Spec task', 'Human changes', 'Reviewer', 'Label'];
const REQUIRED = ['Tool', 'Model', 'Spec task', 'Human changes'];
const AI_TRAILER =
  /^co-authored-by:.*(claude|anthropic|copilot|cursor|chatgpt|openai|gemini|codex|devin|aider)/im;
const FIELD_LINE = new RegExp(
  `^\\s*(?:[-*]\\s+)?[*_]*(${FIELDS.map((f) => f.replace('-', '\\-')).join('|')})[*_]*\\s*:[*_]*\\s*(.*)$`,
  'i',
);

function parseFields(body) {
  const text = (body || '').replace(/<!--[\s\S]*?-->/g, '');
  const fields = {};
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(FIELD_LINE);
    if (match) {
      current = FIELDS.find((f) => f.toLowerCase() === match[1].toLowerCase());
      fields[current] = match[2].trim();
    } else if (/^\s*#/.test(line)) {
      current = null;
    } else if (current === 'Human changes' && line.trim()) {
      fields[current] = `${fields[current]}\n${line.trim()}`.trim();
    }
  }
  return fields;
}

function isBlank(value) {
  return !value || /^<[^>]*>$/.test(value.trim());
}

// Returns { aiAssisted, addLabel, errors } for a PR body, its label names, and its commit messages.
function checkDisclosure(body, labels = [], commitMessages = []) {
  const fields = parseFields(body);
  const errors = [];
  const labelled = labels.includes(LABEL);
  const declared = (fields['AI-assisted'] || '').toLowerCase().replace(/[^a-z]/g, '');
  const aiCommits = commitMessages.filter((message) => AI_TRAILER.test(message)).length;

  if (declared !== 'yes' && declared !== 'no') {
    errors.push('Add the line "AI-assisted: yes" or "AI-assisted: no" to the PR description.');
  }
  if (declared === 'no' && labelled) {
    errors.push(`The PR has the ${LABEL} label but says "AI-assisted: no".`);
  }
  if (declared === 'no' && aiCommits > 0) {
    errors.push(
      `${aiCommits} commit(s) have an AI Co-Authored-By trailer, so the PR is AI-assisted. Set "AI-assisted: yes".`,
    );
  }

  const aiAssisted = declared === 'yes' || labelled || aiCommits > 0;
  if (aiAssisted) {
    for (const name of REQUIRED) {
      if (isBlank(fields[name])) {
        errors.push(`Fill in "${name}:" (it is empty or still a <placeholder>).`);
      }
    }
    if (!isBlank(fields['Spec task']) && !/tasks\.md#IMPL-\d+/i.test(fields['Spec task'])) {
      errors.push('"Spec task:" must name the task as tasks.md#IMPL-<number>.');
    }
  }

  return { aiAssisted, addLabel: aiAssisted && !labelled, errors };
}

// Entry point for actions/github-script.
async function run({ github, context, core }) {
  const pr = context.payload.pull_request;
  const { owner, repo } = context.repo;
  const commits = await github.paginate(github.rest.pulls.listCommits, {
    owner,
    repo,
    pull_number: pr.number,
    per_page: 100,
  });
  const result = checkDisclosure(
    pr.body,
    pr.labels.map((label) => label.name),
    commits.map((item) => item.commit.message),
  );

  if (result.addLabel) {
    try {
      await github.rest.issues.addLabels({ owner, repo, issue_number: pr.number, labels: [LABEL] });
      core.info(`Added the ${LABEL} label.`);
    } catch (error) {
      result.errors.push(`Add the ${LABEL} label to this PR (the check could not: ${error.message}).`);
    }
  }

  core.summary.addHeading('AI disclosure', 2);
  core.summary.addRaw(`AI-assisted: ${result.aiAssisted ? 'yes' : 'no'}\n\n`);
  if (result.errors.length) {
    core.summary.addList(result.errors);
    await core.summary.write();
    core.setFailed(result.errors.join('\n'));
  } else {
    core.summary.addRaw('All required AI disclosure fields are filled in.');
    await core.summary.write();
  }
}

module.exports = { checkDisclosure, parseFields, run, LABEL };
