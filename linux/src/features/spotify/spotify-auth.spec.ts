import {
    authorizeUrl,
    base64url,
    challengeFromSha256Hex,
    codeExchangeBody,
    isInvalidGrant,
    isValidClientId,
    needsRefresh,
    parseCallback,
    parseQuery,
    missingScopes,
    parseTokenResponse,
    refreshBody,
} from './spotify-auth.js';

describe('login do Spotify', () => {
    it('lista os escopos que faltam no token, e nada quando o Spotify não informou', () => {
        expect(missingScopes(['streaming', 'user-read-email'], ['streaming', 'user-read-private'])).toEqual(['user-read-private']);
        expect(missingScopes(null, ['streaming'])).toEqual([]);
    });

    it('gera o code_challenge do vetor de teste do RFC 7636', () => {
        expect(challengeFromSha256Hex('13d31e961a1ad8ec2f16b10c4c982e0876a878ad6df144566ee1894acb70f9c3')).toBe(
            'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
        );
    });

    it('codifica base64url sem preenchimento', () => {
        expect(base64url(new TextEncoder().encode('f'))).toBe('Zg');
        expect(base64url(new TextEncoder().encode('fo'))).toBe('Zm8');
        expect(base64url(new TextEncoder().encode('foo'))).toBe('Zm9v');
        expect(base64url(new Uint8Array([251, 255]))).toBe('-_8');
    });

    it('monta o endereço de autorização com os escopos e o retorno em 127.0.0.1', () => {
        const url = authorizeUrl({clientId: 'abc', challenge: 'xyz', state: 's1'});
        expect(
            url.startsWith('https://accounts.spotify.com/authorize?response_type=code&client_id=abc&scope=user-read-playback-state%20'),
        ).toBeTrue();
        expect(url).toContain('redirect_uri=http%3A%2F%2F127.0.0.1%3A43117%2Fcallback');
        expect(url).toContain('code_challenge_method=S256&code_challenge=xyz&state=s1');
    });

    it('aceita o retorno só com o state certo', () => {
        const params = parseQuery('code=AQB%2Bx&state=s1');
        expect(parseCallback(params, 's1')).toEqual({kind: 'code', code: 'AQB+x'});
        expect(parseCallback(params, 's2')).toEqual({kind: 'invalid'});
        expect(parseCallback(params, '')).toEqual({kind: 'invalid'});
        expect(parseCallback(parseQuery('error=access_denied&state=s1'), 's1')).toEqual({kind: 'denied'});
        expect(parseCallback(parseQuery('state=s1'), 's1')).toEqual({kind: 'invalid'});
        expect(parseQuery(null)).toEqual({});
        expect(parseQuery('a=%E0%A4%A')).toEqual({a: ''});
    });

    it('valida o client id', () => {
        expect(isValidClientId(' 3f9c2a7e5b1d4c8fa06e92b7d3c15e48 ')).toBeTrue();
        expect(isValidClientId('3f9c2a7e5b1d4c8fa06e92b7d3c15e4')).toBeFalse();
        expect(isValidClientId('zf9c2a7e5b1d4c8fa06e92b7d3c15e48')).toBeFalse();
    });

    it('monta os corpos de troca e de renovação', () => {
        expect(codeExchangeBody('abc', 'c d', 'v')).toBe(
            'grant_type=authorization_code&code=c%20d&redirect_uri=http%3A%2F%2F127.0.0.1%3A43117%2Fcallback&client_id=abc&code_verifier=v',
        );
        expect(refreshBody('abc', 'r')).toBe('grant_type=refresh_token&refresh_token=r&client_id=abc');
    });

    it('lê a resposta de token e decide quando renovar', () => {
        expect(parseTokenResponse({access_token: 'a', refresh_token: 'r', expires_in: 3600}, 1000)).toEqual({
            accessToken: 'a',
            refreshToken: 'r',
            expiresAt: 3_601_000,
            scopes: null,
        });
        expect(parseTokenResponse({access_token: 'a', expires_in: 10, scope: 'streaming user-read-email'}, 0)?.scopes).toEqual([
            'streaming',
            'user-read-email',
        ]);
        expect(parseTokenResponse({access_token: 'a', expires_in: 10}, 0)?.refreshToken).toBeNull();
        expect(parseTokenResponse({error: 'invalid_grant'}, 0)).toBeNull();
        expect(isInvalidGrant({error: 'invalid_grant'})).toBeTrue();
        expect(needsRefresh(100_000, 50_000)).toBeTrue();
        expect(needsRefresh(200_000, 50_000)).toBeFalse();
    });
});
