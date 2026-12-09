using Ball.Api.Auth;
using Ball.Api.Controllers.Api.Models;
using Ball.Application.Leaderboards;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ball.Api.Controllers.Api;

[ApiController]
[Authorize]
[Route("api/leaderboards")]
public sealed class LeaderboardController(GetTrackTimeHandler getTrackTime, ListMyTrackTimesHandler listMyTimes, SubmitTimeHandler submit) : ControllerBase
{
    [HttpGet("me")]
    public async Task<ActionResult<IReadOnlyList<TrackTimeView>>> List(CancellationToken cancellationToken)
    {
        if (User.UserId() is not { } userId)
            return Unauthorized();

        return Ok(await listMyTimes.HandleAsync(userId, cancellationToken));
    }

    [HttpGet("{trackId:int}/me")]
    public async Task<ActionResult<TrackTimeView>> Get(int trackId, CancellationToken cancellationToken)
    {
        if (User.UserId() is not { } userId) 
            return Unauthorized();

        var trackTime = await getTrackTime.HandleAsync(userId, trackId, cancellationToken);
        
        if (trackTime is null)
            return NotFound();
        
        return Ok(trackTime);
    }

    [HttpPost("{trackId:int}/me")]
    public async Task<ActionResult<SubmitTimeResponse>> Submit(int trackId, SubmitTimeRequest request, CancellationToken cancellationToken)
    {
        if (User.UserId() is not { } userId) 
            return Unauthorized();
        
        var result = await submit.HandleAsync(userId, trackId, request.TimeMs, cancellationToken);
        
        return result.Status switch
        {
            SubmitTimeStatus.Ok => Ok(new SubmitTimeResponse(result.Improved, result.TrackTime!)),
            SubmitTimeStatus.TrackNotFound => NotFound(),
            _ => Problem(result.Error, statusCode: StatusCodes.Status400BadRequest),
        };
    }
}
