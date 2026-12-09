using Ball.Api.Auth;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Ball.Api.Tests.Auth;

public class GoogleIdTokenValidatorTests
{
    private static GoogleIdTokenValidator Validator(string? clientId) =>
        new(Options.Create(new AuthOptions { GoogleClientId = clientId, JwtSigningKey = BallApiFactory.SigningKey }),
            NullLogger<GoogleIdTokenValidator>.Instance);

    [Theory]
    [InlineData("")]
    [InlineData("not-a-jwt")]
    [InlineData("a.b.c")]
    [InlineData("e30.bm90IGpzb24.c2ln")] // valid base64 parts, but the payload is not JSON
    public async Task A_malformed_token_is_not_a_google_identity(string token)
    {
        Assert.Null(await Validator("client-id.apps.googleusercontent.com").ValidateAsync(token, CancellationToken.None));
    }

    [Fact]
    public async Task Without_a_configured_google_client_no_token_is_accepted()
    {
        Assert.Null(await Validator(null).ValidateAsync("a.b.c", CancellationToken.None));
    }
}
