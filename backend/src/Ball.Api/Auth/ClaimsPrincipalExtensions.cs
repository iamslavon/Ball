using System.Security.Claims;
using Microsoft.IdentityModel.JsonWebTokens;

namespace Ball.Api.Auth;

public static class ClaimsPrincipalExtensions
{
    /// <summary>The signed-in user's id from the access token (<c>sub</c>), or null.</summary>
    public static int? UserId(this ClaimsPrincipal principal) =>
        int.TryParse(principal.FindFirstValue(JwtRegisteredClaimNames.Sub), out var id) ? id : null;
}
