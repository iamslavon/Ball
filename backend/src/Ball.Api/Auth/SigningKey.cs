using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace Ball.Api.Auth;

/// <summary>The one key that both signs (issuer) and checks (JWT bearer) access tokens.</summary>
internal static class SigningKey
{
    public static SymmetricSecurityKey From(AuthOptions options) => new(Encoding.UTF8.GetBytes(options.JwtSigningKey));
}
