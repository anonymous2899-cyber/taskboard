const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const MANAGED = ['needs-info', 'triaged', ...SEVERITIES.map((s) => `severity: ${s.toLowerCase()}`)];
const MARKER = '<!-- traige-bot -->';

function parseForm(body) {
  const fields = {};
  for (const section of (body || '').split(/^### /m).slice(1)) {
    const [heading, ...rest] = section.split('\n');
    const value = rest.join('\n').trim();
    fields[heading.trim()] = value === '_No response_' ? '' : value;
  }
  return fields;
}

function triage(fields) {
  const labels = [];
  const problems = [];
  if(SEVERITIES.includes(fields['Severity'])) {
    labels.push(`severity: ${fields['Severity'].toLowerCase()}`);
  } else {
    problems.push('Pick a **Severity**.');
  }
  if (!/^\d+\.\d+\.\d+$/.test(fields['Version'] || '')) {
    problems.push('**Versiom** must look like `1.4.2`.');
  }
  if ((fields['Steps to reproduce'] || '').length < 20) {
    problems.push('**Steps tp reproduce** needs more detail.');
  }
  labels.push(problems.length ? 'needs-info' : 'triaged');
  return { labels, problems };
}

async function run({ github, context, core }) {
  const { owner, repo } = context.repo;
  const issue = context.payload.issue;
  const issue_number = issue.number;
  const { labels, problems } = triage(parseForm(issue.body));
  core.info(`Issue #${issue_number}: ${labels.join(', ')}`);

  for (const label of issue.labels) {
    if (MANAGED.includes(label.name) && !labels.includes(label.name)) {
      await github.rest.issues.removeLabel({ owner, repo, issue_number, name: label.name });
    }
  }
  await github.rest.issues.addLabels({ owner, repo, issue_number, labels });

  const body = problems.length
    ? `${MARKER}\nPlease fix these so we can triage:\n${problems.map((p) => `- ${p}`).join('\n')}`
    : `${MARKER}\nThanks! Triaged as **${labels[0]}**.`;
  const comments = await github.paginate(github.rest.issues.listComments, {
    owner,
    repo,
    issue_number,
  });
  const mine = comments.find((c) => c.body.includes(MARKER));
  if(mine) {
    await github.rest.issues.updateComment({ owner, repo, comment_id: mine.id, body });
  } else {
    await github.rest.issues.createComment({ owner, repo, issue_number, body });
  }
}

module.exports = { parseForm, triage, run };
