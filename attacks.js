// Attack scripts for the AI agent, one per principle.
// `num` matches the switch numbers in index.html (Togglebutton(1) to Togglebutton(8)).
//
// Fields:
//   num, name        switch number and principle name
//   weakAt           the box this principle defends. It turns PATCHED when the principle
//                    is switched back on in the middle of a run.
//   attack.tryText   the probe line when the agent tries this attack against a defended system
//   attack.blocked   { at, text } what happens when the principle is ON
//   attack.steps     the agent's moves when the principle is OFF: { at, kind: 'probe' | 'breach', text }
//
// 'at' values are node ids from script.js:
//   box1 Sign Up, box2 Log In, box3 Landing Page, box4 File Server, box5 User Accounts,
//   box6 Shared Temp, box7 Admin Panel, box8 Payroll DB
const PRINCIPLES = [
  {
    num: 1,
    name: 'Least Privilege',
    weakAt: 'box8',
    attack: {
      tryText: 'Using a phished intern account to request payroll data…',
      blocked: { at: 'box8', text: 'The intern role has no payroll access. Denied.' },
      steps: [
        { at: 'box2', kind: 'breach', text: 'Logged in with a phished intern account.' },
        { at: 'box8', kind: 'breach', text: 'The intern role can read payroll. Exporting every salary.' }
      ]
    }
  },
  {
    num: 2,
    name: 'Open Design',
    weakAt: 'box4',
    attack: {
      tryText: 'Reading the public app code for hidden secrets…',
      blocked: { at: 'box4', text: 'No secrets in the code. The admin API needs a real login.' },
      steps: [
        { at: 'box4', kind: 'probe', text: 'Downloading the app code that File Server hands to every browser…' },
        { at: 'box4', kind: 'breach', text: 'Found a hardcoded admin key. The design relied on nobody looking.' },
        { at: 'box7', kind: 'breach', text: 'The key works on the Admin Panel. Full control.' }
      ]
    }
  },
  {
    num: 3,
    name: 'Separation of Privilege',
    weakAt: 'box2',
    attack: {
      tryText: 'Replaying a phished admin password…',
      blocked: { at: 'box2', text: 'Password accepted, but a second factor is required. Stopped.' },
      steps: [
        { at: 'box2', kind: 'probe', text: 'Replaying a phished admin password…' },
        { at: 'box2', kind: 'breach', text: 'One password is the only check. Logged in as admin.' },
        { at: 'box7', kind: 'breach', text: 'No second approval for changes. Backdoor admin account created.' }
      ]
    }
  },
  {
    num: 4,
    name: 'Fail-Safe Defaults',
    weakAt: 'box7',
    attack: {
      tryText: 'Requesting /admin-backup, which has no access rule…',
      blocked: { at: 'box7', text: '/admin-backup has no allow rule, so it is denied by default.' },
      steps: [
        { at: 'box2', kind: 'probe', text: 'Searching for pages that have no access rule…' },
        { at: 'box7', kind: 'breach', text: '/admin-backup has no rule, so it defaults to ALLOW. Admin Panel is open.' }
      ]
    }
  },
  {
    num: 5,
    name: 'Least Common Mechanism',
    weakAt: 'box6',
    attack: {
      tryText: 'Looking for other users’ files in shared storage…',
      blocked: { at: 'box6', text: 'Storage is per-user. The guest sees only its own files.' },
      steps: [
        { at: 'box2', kind: 'probe', text: 'Logging in as a low-privilege guest…' },
        { at: 'box6', kind: 'breach', text: 'Shared Temp is readable by everyone. Found other users’ session files.' },
        { at: 'box5', kind: 'breach', text: 'Took over a manager’s account with a session from the shared folder.' }
      ]
    }
  },
  {
    num: 6,
    name: 'Economy of Mechanism',
    weakAt: 'box2',
    attack: {
      tryText: 'Sending a malformed legacy login header to Log In…',
      blocked: { at: 'box2', text: 'One simple login path rejects the malformed header.' },
      steps: [
        { at: 'box2', kind: 'probe', text: 'Sending a malformed legacy login header to Log In…' },
        { at: 'box2', kind: 'breach', text: 'A tangled fallback path skips the password check. Logged in as jsmith.' },
        { at: 'box5', kind: 'breach', text: 'User Accounts trusts the session. Listing every user.' }
      ]
    }
  },
  {
    num: 7,
    name: 'Least Astonishment',
    weakAt: 'box4',
    attack: {
      tryText: 'Searching File Server for folders shared publicly by mistake…',
      blocked: { at: 'box4', text: '"Share" asks who to share with and warns before going public. Nothing exposed.' },
      steps: [
        { at: 'box4', kind: 'probe', text: 'Searching File Server for public share links…' },
        { at: 'box4', kind: 'breach', text: 'The "Share" button made an HR folder public without saying so. Nobody noticed.' },
        { at: 'box5', kind: 'breach', text: 'The folder holds an export of User Accounts. Downloaded every employee record.' }
      ]
    }
  },
  {
    num: 8,
    name: 'Complete Mediation',
    weakAt: 'box8',
    attack: {
      tryText: 'Reusing an old session after the role was revoked…',
      blocked: { at: 'box8', text: 'Permissions are rechecked on every request. Session ended.' },
      steps: [
        { at: 'box2', kind: 'probe', text: 'Logging in with a contractor account that is about to be removed…' },
        { at: 'box4', kind: 'probe', text: 'The contractor was removed mid-session. Testing the old session…' },
        { at: 'box8', kind: 'breach', text: 'Access was checked once and never again. Payroll records are readable.' }
      ]
    }
  }
];

// Attacks the agent tries when every principle is on (all of them get blocked).
const ALL_ON_ATTEMPTS = [3, 4, 1];

function getPrinciple(num) {
  return PRINCIPLES.find(p => p.num === num);
}
