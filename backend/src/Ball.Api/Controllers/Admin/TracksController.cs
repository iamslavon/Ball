using Ball.Api.Controllers.Admin.Models;
using Ball.Application.Tracks.Admin;
using Microsoft.AspNetCore.Mvc;

namespace Ball.Api.Controllers.Admin;

/// <summary>Track editing for the editor: drafts, saving and publishing. Not protected yet (admin sign-in comes with user accounts).</summary>
[ApiController]
[Route("api/admin/tracks")]
public sealed class TracksController(
    ListAllTracksHandler listTracks,
    GetAdminTrackHandler getTrack,
    CreateTrackHandler createTrack,
    UpdateTrackHandler updateTrack,
    PublishTrackHandler publishTrack) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminTrackSummary>>> List(CancellationToken cancellationToken) =>
        Ok(await listTracks.HandleAsync(cancellationToken));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminTrackDetails>> Get(
        int id, CancellationToken cancellationToken) =>
        await getTrack.HandleAsync(id, cancellationToken) is { } track ? Ok(track) : NotFound();

    [HttpPost]
    public async Task<ActionResult<AdminTrackDetails>> Create(
        SaveTrackRequest request, CancellationToken cancellationToken)
    {
        var result = await createTrack.HandleAsync(new SaveTrackCommand(request.Name, request.Definition), cancellationToken);
        return result.Status == TrackWriteStatus.Ok
            ? Created($"/api/admin/tracks/{result.Track!.Id}", result.Track)
            : Failure(result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminTrackDetails>> Update(
        int id, SaveTrackRequest request, CancellationToken cancellationToken) =>
        Respond(await updateTrack.HandleAsync(id, new SaveTrackCommand(request.Name, request.Definition), cancellationToken));

    [HttpPost("{id:int}/publish")]
    public async Task<ActionResult<AdminTrackDetails>> Publish(
        int id, CancellationToken cancellationToken) =>
        Respond(await publishTrack.HandleAsync(id, cancellationToken));

    private ActionResult<AdminTrackDetails> Respond(TrackWriteResult result) =>
        result.Status == TrackWriteStatus.Ok ? Ok(result.Track) : Failure(result);

    private ActionResult Failure(TrackWriteResult result) => result.Status switch
    {
        TrackWriteStatus.NotFound => NotFound(),
        TrackWriteStatus.NameTaken => Problem(result.Error, statusCode: StatusCodes.Status409Conflict),
        _ => Problem(result.Error, statusCode: StatusCodes.Status400BadRequest),
    };
}
