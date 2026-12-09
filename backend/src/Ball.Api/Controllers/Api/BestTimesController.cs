using Ball.Api.Auth;
using Ball.Application.Results;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ball.Api.Controllers.Api;

/// <summary>The signed-in player's best time per track. Only the best is kept.</summary>
[ApiController]
[Authorize]
[Route("api/me/best-times/{trackId:int}")]
public sealed class BestTimesController(GetBestTimeHandler getBest, SubmitTimeHandler submit) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<BestTimeView>> Get(int trackId, CancellationToken cancellationToken)
    {
        if (User.UserId() is not { } userId) return Unauthorized();
        return await getBest.HandleAsync(userId, trackId, cancellationToken) is { } best ? Ok(best) : NotFound();
    }

    /// <summary>Reports a finished race; the response says whether it is the new best.</summary>
    [HttpPost]
    public async Task<ActionResult<SubmitTimeResponse>> Submit(int trackId, SubmitTimeRequest request, CancellationToken cancellationToken)
    {
        if (User.UserId() is not { } userId) return Unauthorized();
        var result = await submit.HandleAsync(userId, trackId, request.TimeMs, cancellationToken);
        return result.Status switch
        {
            SubmitTimeStatus.Ok => Ok(new SubmitTimeResponse(result.Improved, result.Best!)),
            SubmitTimeStatus.TrackNotFound => NotFound(),
            _ => Problem(result.Error, statusCode: StatusCodes.Status400BadRequest),
        };
    }
}
