using Ball.Application.Leaderboards;

namespace Ball.Api.Controllers.Api.Models;

/// <param name="Improved">Whether the submitted time became the new best.</param>
public sealed record SubmitTimeResponse(bool Improved, TrackTimeView TrackTime);
