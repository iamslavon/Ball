using Ball.Api.Auth;
using Ball.Api.Controllers.Api.Models;
using Ball.Application.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ball.Api.Controllers.Api;

/// <summary>The signed-in player's own account.</summary>
[ApiController]
[Authorize]
[Route("api/me")]
public sealed class MeController(GetProfileHandler getProfile, ChangeNicknameHandler changeNickname) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<UserProfile>> Get(CancellationToken cancellationToken) =>
        User.UserId() is { } id && await getProfile.HandleAsync(id, cancellationToken) is { } profile ? Ok(profile) : Unauthorized();

    [HttpPut("nickname")]
    public async Task<ActionResult<UserProfile>> ChangeNickname(ChangeNicknameRequest request, CancellationToken cancellationToken)
    {
        if (User.UserId() is not { } id) return Unauthorized();
        var result = await changeNickname.HandleAsync(id, request.Nickname, cancellationToken);
        return result.Status switch
        {
            NicknameChangeStatus.Ok => Ok(result.Profile),
            NicknameChangeStatus.NotFound => Unauthorized(), // the account behind a still-valid token is gone
            _ => Problem(result.Error, statusCode: StatusCodes.Status400BadRequest),
        };
    }
}
