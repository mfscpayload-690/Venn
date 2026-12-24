// Preload only in the isolated OAuth test server. Production never imports this fixture.
import process from 'node:process';
import assert from 'node:assert/strict';

assert.equal(process.env.GITHUB_CLIENT_ID, 'venn-ci-local');
assert.equal(process.env.HOST, '127.0.0.1');
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input.url ?? input);
  if (url.hostname === '127.0.0.1') return original(input, init);
  const request = new Request(input, init);
  if (url.href === 'https://github.com/login/oauth/access_token') {
    const form = new URLSearchParams(await request.text());
    const code = form.get('code');
    assert(form.get('code_verifier'));
    assert(['111', '222', '333', '444', '555'].includes(code));
    return Response.json({ access_token: code, scope: 'read:user,user:email', token_type: 'bearer' });
  }
  const token = request.headers.get('authorization')?.split(' ')[1];
  assert(token);
  const email =
    token === '555' ? 'dev@example.com' : token === '444' ? 'legacy@example.org' : token + '@example.org';
  if (url.href === 'https://api.github.com/user')
    return Response.json({
      id: Number(token),
      name: 'Test ' + token,
      login: 'developer' + token,
      email: null,
      avatar_url: 'https://avatars.githubusercontent.com/u/' + token,
    });
  if (url.href === 'https://api.github.com/user/emails')
    return Response.json([{ primary: true, verified: token !== '333', email }]);
  throw Error('Unexpected external request during isolated OAuth test');
};
