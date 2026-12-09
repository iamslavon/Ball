namespace Ball.Api.Controllers.Admin.Models;

/// <summary>Body of create and update: the track's name and its definition (JSON in the shared track format, as a string).</summary>
public sealed record SaveTrackRequest(string Name, string Definition);
