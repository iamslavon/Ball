using System.Security.Claims;
using Ball.Application.Auth;
using Ball.Domain.Users;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Ball.Api.Auth;

/// <summary>Issues the app's own JWT: the user id as <c>sub</c>, signed with <see cref="AuthOptions.JwtSigningKey"/>.</summary>
public sealed class JwtAccessTokenIssuer(IOptions<AuthOptions> options, TimeProvider time) : IAccessTokenIssuer
{
    public AccessToken Issue(User user)
    {
        var now = time.GetUtcNow();
        var expiresAt = now.AddDays(options.Value.TokenLifetimeDays);
        var token = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = AuthOptions.Issuer,
            Audience = AuthOptions.Audience,
            Subject = new ClaimsIdentity([new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString())]),
            IssuedAt = now.UtcDateTime,
            NotBefore = now.UtcDateTime,
            Expires = expiresAt.UtcDateTime,
            SigningCredentials = new SigningCredentials(SigningKey.From(options.Value), SecurityAlgorithms.HmacSha256),
        });
        return new AccessToken(token, expiresAt);
    }
}
