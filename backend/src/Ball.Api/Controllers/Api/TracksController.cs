using Ball.Application.Tracks;
using Microsoft.AspNetCore.Mvc;

namespace Ball.Api.Controllers.Api;

[ApiController]
[Route("api/tracks")]
public sealed class TracksController(ListTracksHandler listTracks, GetTrackHandler getTrack) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TrackSummary>>> List(CancellationToken cancellationToken) =>
        Ok(await listTracks.HandleAsync(cancellationToken));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TrackDetails>> Get(int id, CancellationToken cancellationToken) =>
        await getTrack.HandleAsync(id, cancellationToken) is { } track ? Ok(track) : NotFound();
}
