using Ball.Api.Auth;
using Ball.Domain.Users;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;

namespace Ball.Api.Tests.Auth;

public class JwtAccessTokenIssuerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);

    private sealed class FixedTime(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    private static User SignedUpUser()
    {
        var user = User.CreateFromGoogle("google-ann", "Ann", null, Now);
        typeof(User).GetProperty(nameof(User.Id))!.SetValue(user, 7);
        return user;
    }

    [Fact]
    public void A_token_names_the_user_and_expires_after_the_configured_lifetime()
    {
        var options = new AuthOptions { JwtSigningKey = BallApiFactory.SigningKey, TokenLifetimeDays = 30 };

        var token = new JwtAccessTokenIssuer(Options.Create(options), new FixedTime(Now)).Issue(SignedUpUser());

        Assert.Equal(Now.AddDays(30), token.ExpiresAt);
        var jwt = new JsonWebToken(token.Token);
        Assert.Equal("7", jwt.Subject);
        Assert.Equal(Now.AddDays(30).UtcDateTime, jwt.ValidTo);
    }
}
