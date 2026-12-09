namespace Ball.Api.Controllers.Api;

/// <summary>A finished race: total time of all laps, in milliseconds.</summary>
public sealed record SubmitTimeRequest(int TimeMs);
